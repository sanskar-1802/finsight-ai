/**
 * Which external services are configured. Every feature that needs one of
 * these has a fallback, so the app runs end to end with none of them set:
 *   no MONGODB_URI        -> in-memory store (data resets on restart)
 *   no GEMINI_API_KEY     -> template explanations and recommendations
 *   no Vision credentials -> PDFs and images cannot be read; Excel still works
 *   no CLOUDINARY_URL     -> uploaded files are processed but not stored
 *   no Google OAuth keys  -> email and password sign-in only
 */
export const env = {
  mongoUri: process.env.MONGODB_URI ?? "",
  geminiKey: process.env.GEMINI_API_KEY ?? "",
  geminiModel: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  cloudinaryUrl: process.env.CLOUDINARY_URL ?? "",
  googleAuthId: process.env.AUTH_GOOGLE_ID ?? "",
  googleAuthSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
  visionKeyJson: process.env.GOOGLE_VISION_KEY_JSON ?? "",
  visionCredentialsFile: process.env.GOOGLE_APPLICATION_CREDENTIALS ?? "",
};

export const features = {
  database: Boolean(env.mongoUri),
  llm: Boolean(env.geminiKey),
  ocr: Boolean(env.visionKeyJson || env.visionCredentialsFile),
  fileStorage: Boolean(env.cloudinaryUrl),
  googleSignIn: Boolean(env.googleAuthId && env.googleAuthSecret),
};
