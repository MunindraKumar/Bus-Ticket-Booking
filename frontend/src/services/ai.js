import api from './api.js'

export const chatWithAssistant = async (message, history=[]) => {
  try{
    const res = await api.post('/ai/chat', { message, history })
    return res.data
  }catch(err){
    console.error(err)
    return { success:false, message:'AI service not available' }
  }
}

export default { chatWithAssistant }
