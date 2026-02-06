
import React, { useState, useCallback, useEffect } from 'react';
import ChatInterface from './components/ChatInterface';
import LiveVoiceInterface from './components/LiveVoiceInterface';
import { Message, ChatSession, LiveTranscription, Attachment } from './types';
import { GeminiChatService, IbrahimModel } from './services/geminiService';

const App: React.FC = () => {
  const [isLiveActive, setIsLiveActive] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [selectedModel, setSelectedModel] = useState<IbrahimModel>('ibrahim-3-flash');
  const [chatService] = useState<GeminiChatService>(new GeminiChatService());

  const handleSendMessage = async (text: string, attachment?: Attachment) => {
    if (isGenerating) return;
    
    setIsGenerating(true);
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      text,
      timestamp: Date.now(),
      attachment
    };

    setMessages(prev => [...prev, userMessage]);

    const modelMessageId = (Date.now() + 1).toString();
    const modelMessage: Message = {
      id: modelMessageId,
      role: 'model',
      text: '',
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, modelMessage]);

    try {
      let fullText = '';
      const stream = chatService.sendMessageStream(
        text, 
        selectedModel,
        attachment ? { data: attachment.data, mimeType: attachment.mimeType } : undefined
      );
      
      for await (const chunk of stream) {
        fullText += chunk;
        setMessages(prev => prev.map(m => 
          m.id === modelMessageId ? { ...m, text: fullText } : m
        ));
      }
    } catch (err) {
      console.error("Chat Error:", err);
      setMessages(prev => prev.map(m => 
        m.id === modelMessageId ? { ...m, text: "দুঃখিত, কোনো একটি সমস্যা হয়েছে।" } : m
      ));
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveLiveSession = (history: LiveTranscription[]) => {
    if (history.length === 0) return;

    const newMessages: Message[] = history.map((t, idx) => ({
      id: `live-${t.timestamp}-${idx}`,
      role: t.role,
      text: t.text,
      timestamp: t.timestamp
    }));

    setMessages(prev => [...prev, ...newMessages]);
  };

  return (
    <div className="flex h-screen bg-[#131314] text-[#e3e3e3] overflow-hidden">
      <main className="flex-1 relative overflow-hidden">
        <ChatInterface 
          messages={messages}
          onSendMessage={handleSendMessage}
          isGenerating={isGenerating}
          onLiveStart={() => setIsLiveActive(true)}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
        />
        
        {isLiveActive && (
          <LiveVoiceInterface 
            onClose={() => setIsLiveActive(false)} 
            onSaveSession={handleSaveLiveSession}
          />
        )}
      </main>
    </div>
  );
};

export default App;
