import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import multer from 'multer'

const currentDir = path.dirname(fileURLToPath(import.meta.url))
const uploadDir = path.join(currentDir, '../../uploads/chat')
fs.mkdirSync(uploadDir, { recursive: true })

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, uploadDir)
  },
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname)
    const uniqueName = `chat-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`
    callback(null, uniqueName)
  },
})

const fileFilter = (_req, file, callback) => {
  const allowedMimes = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
  ]

  if (allowedMimes.includes(file.mimetype)) {
    callback(null, true)
    return
  }

  callback(
    new Error('Unsupported file format. Please upload an image, PDF, or document.'),
    false,
  )
}

const chatUpload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 15 * 1024 * 1024 },
})

export function uploadChatAttachment(req, res, next) {
  chatUpload.single('attachment')(req, res, (error) => {
    if (!error) {
      next()
      return
    }

    const message =
      error.code === 'LIMIT_FILE_SIZE'
        ? 'File is too large. Maximum chat attachment size is 15MB.'
        : error.message

    res.status(400).json({ success: false, message })
  })
}

export default chatUpload
