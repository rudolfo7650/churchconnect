import { ChatMessage } from "@/components/ChatMessage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Users, MessageCircle, Loader2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ChatRoom, ChatMessage as ChatMessageType } from "@shared/schema";

export default function Messages() {
  const [newMessage, setNewMessage] = useState("");
  const [activeChat, setActiveChat] = useState<string>("");
  const { toast } = useToast();

  // Fetch chat rooms
  const { data: chatRooms = [], isLoading: loadingRooms } = useQuery<ChatRoom[]>({
    queryKey: ['/api/chat-rooms'],
    refetchInterval: 30000, // Refresh every 30 seconds for new rooms
  });

  // Fetch messages for active chat
  const { data: messages = [], isLoading: loadingMessages } = useQuery<ChatMessageType[]>({
    queryKey: ['/api/chat-rooms', activeChat, 'messages'],
    enabled: !!activeChat,
    refetchInterval: 5000, // Refresh every 5 seconds for real-time effect
  });

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      return apiRequest('POST', `/api/chat-rooms/${activeChat}/messages`, { content });
    },
    onSuccess: () => {
      setNewMessage("");
      // Invalidate messages to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/chat-rooms', activeChat, 'messages'] });
      toast({
        title: "Message sent",
        description: "Your message has been sent successfully."
      });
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

  // Set first chat room as active when data loads
  useEffect(() => {
    if (chatRooms.length > 0 && !activeChat) {
      setActiveChat(chatRooms[0].id);
    }
  }, [chatRooms, activeChat]);

  const currentChat = chatRooms.find(chat => chat.id === activeChat);

  return (
    <div className="flex h-screen max-h-screen">
      {/* Chat List Sidebar */}
      <Card className="w-80 rounded-none border-r">
        <CardHeader>
          <CardTitle className="flex items-center gap-2" data-testid="text-chats-title">
            <MessageCircle className="w-5 h-5" />
            Church Chats
          </CardTitle>
        </CardHeader>
        <CardContent className="p-2 space-y-1">
          {loadingRooms ? (
            <div className="flex items-center justify-center p-4">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : chatRooms.length === 0 ? (
            <div className="text-center p-4 text-muted-foreground">
              No chat rooms available
            </div>
          ) : (
            chatRooms.map(chat => (
              <Button
                key={chat.id}
                variant={activeChat === chat.id ? "secondary" : "ghost"}
                className="w-full justify-start h-auto p-3"
                onClick={() => setActiveChat(chat.id)}
                data-testid={`button-chat-${chat.id}`}
              >
                <div className="flex flex-col items-start w-full">
                  <div className="flex items-center justify-between w-full">
                    <span className="font-medium">{chat.name}</span>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="w-3 h-3" />
                    Active chat room
                  </div>
                </div>
              </Button>
            ))
          )}
        </CardContent>
      </Card>

      {/* Chat Messages */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <Card className="rounded-none border-b">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-lg" data-testid="text-current-chat">
                  {currentChat?.name || "Select a chat"}
                </h2>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  {currentChat ? "Active chat room" : "No chat selected"}
                </div>
              </div>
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
          ) : messages.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center text-muted-foreground">
                <MessageCircle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>No messages yet</p>
                <p className="text-sm">Start the conversation!</p>
              </div>
            </div>
          ) : (
            messages.map(message => (
              <ChatMessage 
                key={message.id} 
                id={message.id}
                author={message.userId} // Note: This will need user lookup for names
                content={message.content}
                timestamp={new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                isCurrentUser={false} // TODO: Compare with current user ID
              />
            ))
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