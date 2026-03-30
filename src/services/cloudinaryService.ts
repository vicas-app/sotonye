import axios from 'axios';

const CLOUDINARY_CLOUD_NAME = 'dhojhfbsz';
const CLOUDINARY_UPLOAD_PRESET = 'sotonye';
const CLOUDINARY_FOLDER = 'sotonye/profilepic';

export const uploadToCloudinary = async (base64Image: string): Promise<string> => {
  try {
    // Remove data:image/jpeg;base64, prefix if it exists
    const base64Data = base64Image.includes('base64,') 
      ? base64Image.split('base64,')[1] 
      : base64Image;

    const formData = new FormData();
    formData.append('file', `data:image/jpeg;base64,${base64Data}`);
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
    formData.append('folder', CLOUDINARY_FOLDER);

    const response = await axios.post(
      `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
      formData
    );

    return response.data.secure_url;
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error('Failed to upload image to Cloudinary');
  }
};
