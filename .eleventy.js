const fs = require("node:fs");
const path = require("node:path");

module.exports = async function (eleventyConfig) {
  // Optimize every <img> in the output HTML: resized copies in modern
  // formats, wrapped in <picture>.
  const { eleventyImageTransformPlugin } = await import("@11ty/eleventy-img");
  const imageOptions = {
    formats: ["avif", "webp", "jpeg"],
    widths: [400, 800, "auto"],
    htmlOptions: {
      imgAttributes: {
        // <img> attributes set in the templates override these
        loading: "lazy",
        decoding: "async",
      },
    },
  };
  // In a full build, write the images to .cache/ and copy them into the site
  // at /img/built/. Netlify keeps .cache/ between builds (netlify-plugin-cache
  // in netlify.toml), and eleventy-img skips any image whose output file
  // already exists, so only new or changed images are processed. The dev
  // server makes images on request instead and doesn't need this.
  // The copy happens after the build, not as a passthrough copy: passthrough
  // copies run before the image transform has written anything, so on a
  // build with an empty cache every image would be missing from the site.
  if (process.env.ELEVENTY_RUN_MODE === "build") {
    const imageCacheDir = ".cache/@11ty/img/";
    imageOptions.outputDir = imageCacheDir;
    imageOptions.urlPath = "/img/built/";
    eleventyConfig.on("eleventy.after", ({ directories }) => {
      fs.cpSync(imageCacheDir, path.join(directories.output, "img/built"), { recursive: true });
    });
  }
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, imageOptions);

  // Copy these dirs and files to their respective _site dirs
  // (originals kept at /images/ so existing image URLs still work)
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });
  eleventyConfig.addPassthroughCopy("assets");
  eleventyConfig.addPassthroughCopy("favicon.ico");
  eleventyConfig.addPassthroughCopy("robots.txt");
  eleventyConfig.addPassthroughCopy("_redirects");
  eleventyConfig.addPassthroughCopy("yandex_16ac9ffcc8cf6f38.html");
  eleventyConfig.addPassthroughCopy({
    "node_modules/lite-youtube-embed/src/lite-yt-embed.css": "assets/lite-yt-embed.css",
    "node_modules/lite-youtube-embed/src/lite-yt-embed.js": "assets/lite-yt-embed.js",
    // self-hosted Cardo (regular, Latin), declared in sass/_fonts.scss
    "node_modules/@fontsource/cardo/files/cardo-latin-400-normal.woff2":
      "assets/fonts/cardo-latin-400-normal.woff2",
  });

  // Shortcode for the current year
  eleventyConfig.addShortcode("year", () => `${new Date().getFullYear()}`);

  // eleventyConfig.addFilter("debugger", (...args) => {
  //   console.log(...args)
  //   debugger;
  // });

  // Captioned images from src/images/, e.g.
  //   {% figure "Tullio.jpg", "Tribute to Tullio Robazza, -Archive of the Tasca Estate" %}
  //   {% figurePair "a.jpg", "Caption A", "b.jpg", "Caption B" %}
  // In a caption, ", -" starts a new line; the alt text reads it as ", ".
  const captionHtml = (caption) => caption.replace(/, -/g, "<br>");
  const altText = (caption) =>
    caption
      .replace(/, -/g, ", ")
      .replace(/&(?!#?\w+;)/g, "&amp;") // keep entities like &#8211; intact
      .replace(/"/g, "&quot;");
  // A few scans are too small to fill a phone screen sharply. In the mobile
  // layout these are shown no wider than Lighthouse accepts for their size
  // (it allows 0.75 x 1.5 = 1.125 image pixels per CSS pixel on its test phone)
  // instead of being stretched to full width. The cap is worked out from the
  // file's real width, so a larger scan of one of these needs no cap and gets none.
  const { default: Image } = await import("@11ty/eleventy-img");
  const capOnPhones = ["KopekInterior.jpg", "CarusoNonno.jpg", "DetailSketch.jpg"];
  const phoneMaxWidth = new Map();
  eleventyConfig.on("eleventy.before", async () => {
    phoneMaxWidth.clear();
    for (const image of capOnPhones) {
      const stats = await Image(`src/images/${image}`, {
        statsOnly: true, dryRun: true, widths: ["auto"], formats: ["jpeg"],
      });
      const cap = Math.floor(stats.jpeg[0].width / 1.125) - 1;
      if (cap < 430) phoneMaxWidth.set(image, cap); // 430px: widest common phone
    }
  });
  const phoneCap = (image) =>
    phoneMaxWidth.has(image) ? ` style="--phone-max-width: ${phoneMaxWidth.get(image)}px"` : "";

  const figure = (image, caption, attributes = "", imgAttributes = "") =>
    `<figure${attributes}><img src="/images/${image}" alt="${altText(caption)}"${imgAttributes}${phoneCap(image)}>` +
    `<figcaption>${captionHtml(caption)}</figcaption></figure>`;

  // The first figure on a page is usually its largest visible element, so
  // load it right away at high priority instead of lazily. Eager images need
  // an explicit sizes (widths from sass/_base.scss and _mobile.scss).
  const figuresSeen = new Map();
  eleventyConfig.on("eleventy.before", () => figuresSeen.clear());
  const isFirstFigure = (page) => {
    const count = figuresSeen.get(page.inputPath) || 0;
    figuresSeen.set(page.inputPath, count + 1);
    return count === 0;
  };
  const eager = (sizes) => ` loading="eager" fetchpriority="high" sizes="${sizes}"`;

  eleventyConfig.addShortcode("figure", function (image, caption) {
    const img = isFirstFigure(this.page) ? eager("(max-width: 1024px) 100vw, 700px") : "";
    return figure(image, caption, ' class="image-single"', img);
  });
  eleventyConfig.addShortcode("figurePair", function (image1, caption1, image2, caption2) {
    const img = isFirstFigure(this.page) ? eager("(max-width: 1024px) 100vw, 336px") : "";
    return `<div class="image-pair">${figure(image1, caption1, "", img)}${figure(image2, caption2, "", img)}</div>`;
  });

  // YouTube video that loads the player only when clicked (lite-youtube-embed).
  // Pages using it need `youtube: true` in their front matter.
  //   {% youtube "GdIYWchxEcM", "Video title" %}
  // Without JavaScript it is a link to the video on YouTube.
  // The open tag sits on its own line so Markdown keeps this as an HTML block.
  eleventyConfig.addShortcode("youtube", (id, title) => {
    const safeTitle = title.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    return (
      `<lite-youtube videoid="${id}" title="${safeTitle}" ` +
      `style="background-image: url('https://i.ytimg.com/vi/${id}/hqdefault.jpg');">\n` +
      `<a href="https://www.youtube.com/watch?v=${id}" class="lyt-playbtn" title="Play Video">` +
      `<span class="lyt-visually-hidden">Play Video: ${safeTitle}</span></a>\n` +
      `</lite-youtube>`
    );
  });

  return {
    markdownTemplateEngine: "njk",
    dataTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    dir: {
      input: "src",
      output: "_site",
      layouts: "_layouts",
      data: "_data",
    },
  };
};
