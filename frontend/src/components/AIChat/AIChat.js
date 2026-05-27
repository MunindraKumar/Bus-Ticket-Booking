import React, { useState } from 'react'
import { chatWithAssistant } from '../../services/ai.js'

export default function AIChat(){
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const sendMessage = async () => {
    if(!input) return
    const userMessage = { role: 'user', content: input }
    setMessages(m => [...m, userMessage])
    setLoading(true)
    try{
      const res = await chatWithAssistant(input, messages)
      setMessages(m => [...m, { role: 'assistant', content: res.message }])
    }catch(err){
      setMessages(m => [...m, { role: 'assistant', content: 'Sorry, I could not process that.' }])
    }finally{
      setLoading(false)
      setInput('')
    }
  }

  return (
    <div className="fixed right-6 bottom-6 w-96 h-128 bg-white dark:bg-gray-800 rounded-xl shadow-xl flex flex-col overflow-hidden">
      <div className="px-4 py-3 border-b dark:border-gray-700">AI Travel Assistant</div>
      <div className="flex-1 p-4 overflow-auto space-y-3">
        {messages.map((m,i)=> (
          <div key={i} className={m.role==='user'? 'text-right text-sm':'text-left text-sm'}>
            <div className={`inline-block p-2 rounded ${m.role==='user'? 'bg-blue-500 text-white':'bg-gray-100 dark:bg-gray-700'}`}>{m.content}</div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t dark:border-gray-700 flex gap-2">
        <input value={input} onChange={(e)=>setInput(e.target.value)} className="flex-1 px-3 py-2 rounded bg-gray-50 dark:bg-gray-700" placeholder="Ask travel questions..." />
        <button onClick={sendMessage} className="px-3 py-2 rounded bg-blue-500 text-white">{loading? '...' : 'Send'}</button>
      </div>
    </div>
  )
}
