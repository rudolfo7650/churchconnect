import { ChatMessage } from "@/components/ChatMessage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Users, MessageCircle, Loader2, ArrowLeft, Menu, Wifi, WifiOff } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import React from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useWebSocket } from "@/hooks/useWebSocket";
import type { ChatRoom, ChatMessage as ChatMessageType, User } from "@shared/schema";

export default function Messages() {
  const [newMessage, setNewMessage] = useState("");
  const [activeChat, setActiveChat] = useState<string>("");
  const [showChatList, setShowChatList] = useState(true); // Mobile state management
  const [realTimeMessages, setRealTimeMessages] = useState<ChatMessageType[]>([]);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // Get current user information for WebSocket
  const { data: user } = useQuery<User>({
    queryKey: ['/api/auth/user'],
    retry: false
  });

  // Initialize WebSocket connection
  const webSocket = useWebSocket(user?.id, user?.role, user?.churchId);

  // Fetch chat rooms (reduced polling since WebSocket handles real-time updates)
  const { data: chatRooms = [], isLoading: loadingRooms } = useQuery<ChatRoom[]>({
    queryKey: ['/api/chat-rooms'],
    refetchInterval: 60000, // Reduced to 1 minute since rooms don't change frequently
  });

  // Fetch messages for active chat (initial load only, WebSocket handles real-time)
  const { data: messages = [], isLoading: loadingMessages } = useQuery<ChatMessageType[]>({
    queryKey: ['/api/chat-rooms', activeChat, 'messages'],
    enabled: !!activeChat,
    refetchOnWindowFocus: false, // Disable auto-refresh, use WebSocket
  });

  // Send message mutation with WebSocket broadcasting
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const result = await apiRequest('POST', `/api/chat-rooms/${activeChat}/messages`, { content });
      
      // Broadcast new message via WebSocket
      if (webSocket.isConnected && webSocket.isAuthenticated) {
        webSocket.sendMessage('new_message', {
          chatRoomId: activeChat,
          message: result
        });
      }
      
      return result;
    },
    onSuccess: (newMessage) => {
      setNewMessage("");
      // Add message to real-time list immediately for instant feedback
      setRealTimeMessages(prev => [...prev, newMessage]);
    },
    onError: (error: any) => {
      toast({
        title: "Error sending message",
        description: error.message || "Failed to send message. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSendMessage = () => {
    if (newMessage.trim() && !sendMessageMutation.isPending) {
      sendMessageMutation.mutate(newMessage.trim());
    }
  };

  // WebSocket message handler for real-time updates
  const handleWebSocketMessage = useCallback((message: any) => {
    switch (message.type) {
      case 'message_received':
        // Add new message to real-time list if it's for current chat room
        if (message.chatRoomId === activeChat && message.message) {
          setRealTimeMessages(prev => {
            // Avoid duplicates by checking message ID
            const exists = prev.some(m => m.id === message.message.id);
            return exists ? prev : [...prev, message.message];
          });
        }
        break;
      
      case 'typing_indicator':
        if (message.chatRoomId === activeChat && message.userId !== user?.id) {
          setTypingUsers(prev => {
            const newSet = new Set(prev);
            if (message.isTyping) {
              newSet.add(message.userId);
            } else {
              newSet.delete(message.userId);
            }
            return newSet;
          });
        }
        break;

      case 'user_joined':
      case 'user_left':
      case 'user_disconnected':
        // Could show notifications for user presence
        break;
    }
  }, [activeChat, user?.id]);

  // Set up WebSocket message listener
  useEffect(() => {
    if (webSocket.isConnected && webSocket.isAuthenticated) {
      const cleanup = webSocket.onMessage(handleWebSocketMessage);
      return cleanup;
    }
  }, [webSocket.isConnected, webSocket.isAuthenticated]);

  // Join active chat room via WebSocket
  useEffect(() => {
    if (activeChat && webSocket.isConnected && webSocket.isAuthenticated) {
      webSocket.joinRoom(activeChat);
      setRealTimeMessages([]); // Clear real-time messages when switching rooms
      setTypingUsers(new Set()); // Clear typing indicators
    }
  }, [activeChat, webSocket.isConnected, webSocket.isAuthenticated]);

  // Set first chat room as active when data loads
  useEffect(() => {
    if (chatRooms.length > 0 && !activeChat) {
      setActiveChat(chatRooms[0].id);
    }
  }, [chatRooms, activeChat]);

  // Combine initial messages with real-time messages
  const allMessages = React.useMemo(() => {
    const combined = [...messages, ...realTimeMessages];
    // Remove duplicates by ID and sort by timestamp
    const unique = combined.reduce((acc, msg) => {
      if (!acc.some(m => m.id === msg.id)) {
        acc.push(msg);
      }
      return acc;
    }, [] as ChatMessageType[]);
    
    return unique.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [messages, realTimeMessages]);

  // Handle chat selection with mobile navigation
  const handleChatSelect = (chatId: string) => {
    setActiveChat(chatId);
    setShowChatList(false); // Hide chat list on mobile when chat is selected
  };

  // Handle back to chat list on mobile
  const handleBackToChatList = () => {
    setShowChatList(true);
  };

  const currentChat = chatRooms.find(chat => chat.id === activeChat);

  return (
    <div className="h-[calc(100vh-4rem)] max-h-[calc(100vh-4rem)] flex flex-col md:flex-row">
      {/* Chat List Sidebar - Mobile: Full screen when showChatList is true, Desktop: Always visible */}
      <div className={`${showChatList ? 'flex' : 'hidden'} md:flex md:w-80 flex-col bg-background border-r md:border-r-border`}>
        <Card className="flex-1 rounded-none border-0 md:border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2" data-testid="text-chats-title">
            <MessageCircle className="w-5 h-5" />
            Church Chats
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 space-y-4">
          {loadingRooms ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : chatRooms.length === 0 ? (
            <div className="text-center p-4 text-muted-foreground">
              No chat rooms available
            </div>
          ) : (
            <div className="space-y-6">
              {/* General Chat Rooms Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-2">
                  <MessageCircle className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    General Chats
                  </h3>
                </div>
                <div className="space-y-2">
                  {chatRooms.filter(chat => chat.name.toLowerCase().includes('general') || chat.name.toLowerCase().includes('main')).map(chat => (
                    <button
                      key={chat.id}
                      onClick={() => handleChatSelect(chat.id)}
                      data-testid={`button-chat-${chat.id}`}
                      className={`group relative w-full p-4 rounded-xl text-left transition-all duration-200 hover:shadow-lg hover:scale-[1.02] ${
                        activeChat === chat.id 
                          ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg scale-[1.02]' 
                          : 'bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-950/50 dark:to-purple-950/50 hover:from-blue-100 hover:to-purple-100 dark:hover:from-blue-900/50 dark:hover:to-purple-900/50'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className={`font-semibold ${activeChat === chat.id ? 'text-white' : 'text-foreground'}`}>
                            {chat.name}
                          </span>
                          <div className={`w-2 h-2 rounded-full ${activeChat === chat.id ? 'bg-white/30' : 'bg-green-500'}`} />
                        </div>
                        <div className={`flex items-center gap-2 text-xs ${activeChat === chat.id ? 'text-white/80' : 'text-muted-foreground'}`}>
                          <Users className="w-3 h-3" />
                          <span>Community Discussion</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Ministry & Groups Section */}
              <div className="space-y-3">
                <div className="flex items-center gap-2 px-2">
                  <Users className="w-4 h-4 text-muted-foreground" />
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                    Ministry Groups
                  </h3>
                </div>
                <div className="space-y-2">
                  {chatRooms.filter(chat => !chat.name.toLowerCase().includes('general') && !chat.name.toLowerCase().includes('main')).map(chat => (
                    <button
                      key={chat.id}
                      onClick={() => handleChatSelect(chat.id)}
                      data-testid={`button-chat-${chat.id}`}
                      className={`group relative w-full p-4 rounded-xl text-left transition-all duration-200 hover:shadow-lg hover:scale-[1.02] ${
                        activeChat === chat.id 
                          ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg scale-[1.02]' 
                          : 'bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/50 hover:from-emerald-100 hover:to-teal-100 dark:hover:from-emerald-900/50 dark:hover:to-teal-900/50'
                      }`}
                    >
                      <div className="flex flex-col gap-2">
                        <div className="flex items-center justify-between">
                          <span className={`font-semibold ${activeChat === chat.id ? 'text-white' : 'text-foreground'}`}>
                            {chat.name}
                          </span>
                          <div className={`w-2 h-2 rounded-full ${activeChat === chat.id ? 'bg-white/30' : 'bg-green-500'}`} />
                        </div>
                        <div className={`flex items-center gap-2 text-xs ${activeChat === chat.id ? 'text-white/80' : 'text-muted-foreground'}`}>
                          <Users className="w-3 h-3" />
                          <span>Ministry Chat</span>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
        </Card>
      </div>

      {/* Chat Messages - Mobile: Full screen when showChatList is false, Desktop: Always visible */}
      <div className={`${!showChatList ? 'flex' : 'hidden'} md:flex flex-1 flex-col`}>
        {/* Chat Header */}
        <Card className="rounded-none border-b">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {/* Mobile Back Button */}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleBackToChatList}
                  className="md:hidden"
                  data-testid="button-back-to-chats"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                
                <div>
                  <h2 className="font-semibold text-lg" data-testid="text-current-chat">
                    {currentChat?.name || "Select a chat"}
                  </h2>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" />
                    <span>{currentChat ? "Active chat room" : "No chat selected"}</span>
                    {/* WebSocket Connection Status */}
                    {webSocket.isConnected ? (
                      <Badge variant="secondary" className="text-xs flex items-center gap-1">
                        <Wifi className="w-3 h-3" />
                        Live
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="text-xs flex items-center gap-1">
                        <WifiOff className="w-3 h-3" />
                        Offline
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Mobile Chat List Toggle */}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowChatList(true)}
                className="md:hidden"
                data-testid="button-toggle-chats"
              >
                <Menu className="w-5 h-5" />
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Messages Area */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-muted/20">
          {!activeChat ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Select a chat room to view messages</p>
              </div>
            </div>
          ) : loadingMessages ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
          ) : allMessages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No messages yet</p>
                <p className="text-sm">Start the conversation!</p>
              </div>
            </div>
          ) : (
            <>
              {allMessages.map(message => (
                <ChatMessage 
                  key={message.id} 
                  id={message.id}
                  author={message.userId} // Note: This will need user lookup for names
                  content={message.content}
                  timestamp={new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  isCurrentUser={message.userId === user?.id}
                />
              ))}
              {/* Show typing indicators */}
              {typingUsers.size > 0 && (
                <div className="text-sm text-muted-foreground italic">
                  {Array.from(typingUsers).join(', ')} {typingUsers.size === 1 ? 'is' : 'are'} typing...
                </div>
              )}
            </>
          )}
        </div>

        {/* Message Input */}
        <Card className="rounded-none border-t">
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder={activeChat ? "Type your message..." : "Select a chat room first"}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                disabled={!activeChat || sendMessageMutation.isPending}
                data-testid="input-message"
                className="flex-1"
              />
              <Button 
                onClick={handleSendMessage} 
                disabled={!activeChat || !newMessage.trim() || sendMessageMutation.isPending}
                data-testid="button-send"
              >
                {sendMessageMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}