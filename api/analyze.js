import { handle } from '../worker/index.js'

export default {
  fetch(request) {
    return handle(request, {
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      GEMINI_MODEL: process.env.GEMINI_MODEL
    })
  }
}
