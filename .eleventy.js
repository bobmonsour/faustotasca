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
