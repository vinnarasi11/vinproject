export async function processImage(
  file: File,
  maxWidth = 1200,
  quality = 0.75
): Promise<string> {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      "Only JPG, PNG and WebP images are supported."
    );
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error(
      "Image size must be less than 5 MB."
    );
  }

  return new Promise((resolve, reject) => {
    const image = new Image();
    const objectUrl = URL.createObjectURL(file);

    image.onload = () => {
      try {
        const ratio = Math.min(
          1,
          maxWidth / Math.max(image.width, image.height)
        );

        const canvas = document.createElement("canvas");

        canvas.width = Math.max(
          1,
          Math.round(image.width * ratio)
        );

        canvas.height = Math.max(
          1,
          Math.round(image.height * ratio)
        );

        const context = canvas.getContext("2d");

        if (!context) {
          throw new Error("Image processing failed.");
        }

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const result = canvas.toDataURL(
          "image/webp",
          quality
        );

        if (result.length > 700_000) {
          throw new Error(
            "Compressed image is too large. Choose a smaller photo."
          );
        }

        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Unable to read image."));
    };

    image.src = objectUrl;
  });
}