export const PDF_STYLE = {
  pageSize: "A4",
  margin: 50,
  // Relative to the working directory: backend/ locally, the bundle folder on Lambda.
  fonts: {
    regular: "assets/fonts/Arimo-Regular.ttf",
    bold: "assets/fonts/Arimo-Bold.ttf",
  },
  sizes: {
    name: 20,
    headline: 12,
    heading: 11,
    body: 9.5,
    small: 9,
  },
  colors: {
    text: "#111111",
    muted: "#555555",
    rule: "#999999",
  },
  bulletIndent: 12,
  fileNameMaxLength: 100,
};

export const CV_UPLOAD = {
  contentType: "application/pdf",
  maxBytes: 1024 * 1024,
  pdfMagicBytes: "%PDF-",
  headerMaxLines: 6,
  textMinLength: 200,
  textMaxLength: 20_000,
};
