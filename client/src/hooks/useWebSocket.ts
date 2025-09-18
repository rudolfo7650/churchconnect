import { useEffect, useRef, useState, useCallback } from 'react';
import type { ChatMessage } from '@shared/schema';

interface WebSocketMessage {
  type: 'auth_success' | 'auth_error' | 'join_success' | 'join_error' | 'message_received' | 
        'user_joined' | 'user_left' | 'user_disconnected' | 'typing_indicator' | 'error' |
        'message_edited' | 'message_deleted';
  message?: ChatMessage;
  messageId?: string;
  content?: string;
  chatRoomId?: string;
  userId?: string;
  userRole?: string;
  connectionId?: string;
  isTyping?: boolean;
  error?: string;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  isAuthenticated: boolean;
  sendMessage: (type: string, data: any) => void;
  onMessage: (callback: (message: WebSocketMessage) => void) => void;
  joinRoom: (chatRoomId: string) => void;
  leaveRoom: () => void;
  startTyping: () => void;
  stopTyping: () => void;
}

export function useWebSocket(userId?: string, userRole?: string, churchId?: string): UseWebSocketReturn {
  const ws = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const messageCallbacks = useRef<Set<(message: WebSocketMessage) => void>>(new Set());
  const currentRoomId = useRef<string | null>(null);

  useEffect(() => {
    if (!userId || !userRole) return;

    // Create WebSocket connection
    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${location.host}/ws/chat`;
    
    try {
      ws.current = new WebSocket(wsUrl);
      
      ws.current.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        
        // Authenticate immediately after connection
        if (ws.current && ws.current.readyState === WebSocket.OPEN) {
          ws.current.send(JSON.stringify({
            type: 'auth',
            userId,
            userRole,
            churchId
          }));
        }
      };

      ws.current.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          
          // Handle authentication response
          if (message.type === 'auth_success') {
            console.log('WebSocket authenticated successfully');
            setIsAuthenticated(true);
          } else if (message.type === 'auth_error') {
            console.error('WebSocket authentication failed:', message.error);
            setIsAuthenticated(false);
          }
          
          // Notify all message callbacks
          messageCallbacks.current.forEach(callback => {
            try {
              callback(message);
            } catch (error) {
              console.error('Error in message callback:', error);
            }
          });
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      ws.current.onclose = () => {
        console.log('WebSocket connection closed');
        setIsConnected(false);
        setIsAuthenticated(false);
      };

      ws.current.onerror = (error) => {
        console.error('WebSocket error:', error);
        setIsConnected(false);
        setIsAuthenticated(false);
      };

    } catch (error) {
      console.error('Failed to create WebSocket connection:', error);
    }

    // Cleanup on unmount
    return () => {
      if (ws.current) {
        ws.current.close();
      }
      messageCallbacks.current.clear();
    };
  }, [userId, userRole, churchId]);

  const sendMessage = useCallback((type: string, data: any) => {
    if (ws.current && ws.current.readyState === WebSocket.OPEN) {
      ws.current.send(JSON.stringify({ type, ...data }));
    }
  }, []);

  const onMessage = useCallback((callback: (message: WebSocketMessage) => void) => {
    messageCallbacks.current.add(callback);
    
    // Return cleanup function
    return () => {
      messageCallbacks.current.delete(callback);
    };
  }, []);

  const joinRoom = useCallback((chatRoomId: string) => {
    if (currentRoomId.current !== chatRoomId) {
      currentRoomId.current = chatRoomId;
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'join_room', chatRoomId }));
      }
    }
  }, []);

  const leaveRoom = useCallback(() => {
    if (currentRoomId.current) {
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'leave_room', chatRoomId: currentRoomId.current }));
      }
      currentRoomId.current = null;
    }
  }, []);

  const startTyping = useCallback(() => {
    if (currentRoomId.current) {
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'typing_start', chatRoomId: currentRoomId.current }));
      }
    }
  }, []);

  const stopTyping = useCallback(() => {
    if (currentRoomId.current) {
      if (ws.current && ws.current.readyState === WebSocket.OPEN) {
        ws.current.send(JSON.stringify({ type: 'typing_stop', chatRoomId: currentRoomId.current }));
      }
    }
  }, []);

  return {
    isConnected,
    isAuthenticated,
    sendMessage,
    onMessage,
    joinRoom,
    leaveRoom,
    startTyping,
    stopTyping,
  };
}