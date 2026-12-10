module.exports = async function (eleventyConfig) {
  // Optimize every <img> in the output HTML: resized copies in modern
  // formats, wrapped in <picture>, written to _site/img/
  const { eleventyImageTransformPlugin } = await import("@11ty/eleventy-img");
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "jpeg"],
    widths: [400, 800, "auto"],
    htmlOptions: {
      imgAttributes: {
        // <img> attributes set in the templates override these
        loading: "lazy",
        decoding: "async",
      },
    },
  });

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
  const figure = (image, caption, attributes = "") =>
    `<figure${attributes}><img src="/images/${image}" alt="${altText(caption)}">` +
    `<figcaption>${captionHtml(caption)}</figcaption></figure>`;

  eleventyConfig.addShortcode("figure", (image, caption) =>
    figure(image, caption, ' class="image-single"')
  );
  eleventyConfig.addShortcode("figurePair", (image1, caption1, image2, caption2) =>
    `<div class="image-pair">${figure(image1, caption1)}${figure(image2, caption2)}</div>`
  );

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
