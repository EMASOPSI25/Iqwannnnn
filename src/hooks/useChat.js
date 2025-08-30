import React, { useState, useCallback } from 'react';
import { PFA, generateBotResponse } from '@/lib/pfa-response-generator';

export const useChat = (speak, logInteraction, onApiError) => {
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Halo! Saya Karuna, asisten AI yang siap mendengarkan dan membantu kamu. Bagaimana perasaanmu hari ini?",
      sender: 'bot',
      timestamp: new Date(),
      pfaCategory: PFA.LOOK,
    }
  ]);
  const [isTyping, setIsTyping] = useState(false);

  // helper untuk menambahkan pesan
  const addMessage = useCallback((messageData, sender) => {
    const newMessage = typeof messageData === 'string'
      ? {
          id: Date.now(),
          text: messageData,
          sender,
          timestamp: new Date()
        }
      : { ...messageData, sender };

    setMessages(prev => [...prev, newMessage]);
    return newMessage;
  }, []);

  const sendMessage = useCallback(async (text, currentMood) => {
    if (!text.trim()) return;

    const userMessage = {
      id: Date.now(),
      text,
      sender: 'user',
      timestamp: new Date()
    };

    // Tambahkan pesan user ke state
    setMessages(prev => [...prev, userMessage]);

    // Logging interaksi
    if (!text.startsWith('[')) {
      logInteraction(userMessage);
    } else {
      logInteraction({ ...userMessage, sender: 'internal_command' });
    }

    setIsTyping(true);

    try {
      // ambil snapshot pesan terbaru
      const currentMessages = [...messages, userMessage];
      console.log("📩 Current Messages before bot response:", currentMessages);

      // panggil response generator
      const { text: botResponseText, pfaCategory } = await generateBotResponse(
        text,
        currentMood,
        currentMessages
      );

      const botMessage = {
        id: Date.now(),
        text: botResponseText,
        sender: 'bot',
        timestamp: new Date(),
        pfaCategory
      };

      // tambahkan pesan bot
      setMessages(prev => [...prev, botMessage]);
      logInteraction(botMessage);

      // bicara (text-to-speech)
      speak(botResponseText);

    } catch (error) {
      console.error("❌ Error getting bot response:", error);
      if (onApiError) onApiError(error);

      const errorMessage = {
        id: Date.now(),
        text: "Maaf, sepertinya saya sedang mengalami sedikit gangguan. Bisakah kita coba lagi beberapa saat nanti?",
        sender: 'bot',
        timestamp: new Date(),
        pfaCategory: PFA.LINK
      };

      setMessages(prev => [...prev, errorMessage]);
      logInteraction(errorMessage);

    } finally {
      setIsTyping(false);
    }
  }, [messages, speak, logInteraction, onApiError]);

  return { messages, isTyping, sendMessage, addMessage };
};
