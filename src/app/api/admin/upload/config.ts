// This configuration is for App Router API routes
// It exports the config for the upload route to handle larger files

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb', // Allow up to 10MB file uploads
    },
  },
};
