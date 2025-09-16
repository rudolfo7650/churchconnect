import { ChatMessage } from "@/components/ChatMessage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Send, Users, MessageCircle } from "lucide-react";
import { useState } from "react";

export default function Messages() {
  const [newMessage, setNewMessage] = useState("");
  const [activeChat, setActiveChat] = useState("general");
  
  // todo: remove mock functionality - replace with real WebSocket connection
  const mockChats = [
    { id: "general", name: "General Chat", memberCount: 147, unread: 3 },
    { id: "prayer", name: "Prayer Requests", memberCount: 89, unread: 1 },
    { id: "youth", name: "Youth Group", memberCount: 24, unread: 0 },
    { id: "volunteers", name: "Volunteers", memberCount: 45, unread: 5 }
  ];

  const mockMessages = [
    {
      id: "1",
      author: "Pastor Michael",
      authorAvatar: "",
      content: "Good morning everyone! Looking forward to seeing you all at Sunday service.",
      timestamp: "9:30 AM",
      isCurrentUser: false
    },
    {
      id: "2", 
      author: "Sarah Johnson",
      authorAvatar: "",
      content: "Excited for the Christmas outreach event! Still need a few more volunteers.",
      timestamp: "9:45 AM",
      isCurrentUser: false
    },
    {
      id: "3",
      author: "You",
      authorAvatar: "",
      content: "I can help with the Christmas outreach! Count me in.",
      timestamp: "10:15 AM",
      isCurrentUser: true
    },
    {
      id: "4",
      author: "Mary Thompson",
      authorAvatar: "",
      content: "Thank you for all the prayers for my mother. She's doing much better! 🙏",
      timestamp: "10:32 AM", 
      isCurrentUser: false
    }
  ];

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      console.log(`Sending message to ${activeChat}:`, newMessage);
      setNewMessage("");
    }
  };

  const currentChat = mockChats.find(chat => chat.id === activeChat);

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
          {mockChats.map(chat => (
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
                  {chat.unread > 0 && (
                    <Badge variant="destructive" className="ml-2 px-1.5 py-0.5 text-xs">
                      {chat.unread}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Users className="w-3 h-3" />
                  {chat.memberCount} members
                </div>
              </div>
            </Button>
          ))}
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
                  {currentChat?.name}
                </h2>
                <div className="flex items-center gap-1 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  {currentChat?.memberCount} members
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Messages Area */}
        <div className="flex-1 p-4 space-y-4 overflow-y-auto bg-muted/20">
          {mockMessages.map(message => (
            <ChatMessage key={message.id} {...message} />
          ))}
        </div>

        {/* Message Input */}
        <Card className="rounded-none border-t">
          <CardContent className="p-4">
            <div className="flex gap-2">
              <Input
                placeholder="Type your message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                data-testid="input-message"
              />
              <Button onClick={handleSendMessage} disabled={!newMessage.trim()} data-testid="button-send">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}