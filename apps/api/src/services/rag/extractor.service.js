const { PDFParse } = require("pdf-parse");
const ApiError = require("../../utils/ApiError");

async function extractTextFromBuffer({ buffer, fileType }) {
  if (!buffer || buffer.length === 0) {
    throw new ApiError(400, "Uploaded file is empty.", "EMPTY_DOCUMENT");
  }

  if (fileType === "txt" || fileType === "md") {
    const text = buffer.toString("utf8").replace(/\r\n/g, "\n").trim();
    if (!text) {
      throw new ApiError(
        400,
        "Document contains no readable text.",
        "EMPTY_DOCUMENT"
      );
    }
    return {
      pages: [{ pageNumber: null, text }],
      pageCount: null,
    };
  }

  if (fileType === "pdf") {
    const parser = new PDFParse({ data: buffer });
    try {
      const result = await parser.getText();
      const rawPages = Array.isArray(result?.pages) ? result.pages : [];

      const pages = rawPages
        .map((page, index) => ({
          pageNumber: page.num || index + 1,
          text: String(page.text || "").replace(/\r\n/g, "\n").trim(),
        }))
        .filter((page) => page.text.length > 0);

      if (pages.length === 0) {
        const fallbackText = String(result?.text || "").trim();
        if (!fallbackText) {
          throw new ApiError(
            400,
            "PDF contains no extractable text.",
            "EMPTY_DOCUMENT"
          );
        }
        return {
          pages: [{ pageNumber: 1, text: fallbackText }],
          pageCount: result?.total || 1,
        };
      }

      return {
        pages,
        pageCount: result?.total || pages.length,
      };
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        400,
        "Failed to extract text from the uploaded PDF.",
        "PDF_EXTRACTION_FAILED"
      );
    } finally {
      await parser.destroy().catch(() => {});
    }
  }

  throw new ApiError(400, "Unsupported document type.", "UNSUPPORTED_FILE_TYPE");
}

module.exports = {
  extractTextFromBuffer,
};
