import axios from 'axios'
import { demoAction, demoMode } from './demo'

export const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export async function post(path, body, options) {
  if (demoMode) return demoAction(path, body)
  const response = await axios.post(API_BASE + path, body, options)
  return response.data
}
export default API_BASE
