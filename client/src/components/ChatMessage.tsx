import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface ChatMessageProps {
  id: string;
  author: string;
  authorAvatar?: string;
  content: string;
  timestamp: string;
  isCurrentUser: boolean;
}

export function ChatMessage({
  id,
  author,
  authorAvatar,
  content,
  timestamp,
  isCurrentUser
}: ChatMessageProps) {
  const initials = author.split(' ').map(n => n[0]).join('').toUpperCase();

  return (
    <div 
      className={`flex gap-3 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
      data-testid={`message-${id}`}
    >
      <Avatar className="w-8 h-8 flex-shrink-0">
        <AvatarImage src={authorAvatar} />
        <AvatarFallback className="text-xs">{initials}</AvatarFallback>
      </Avatar>
      
      <div className={`max-w-[75%] sm:max-w-sm md:max-w-md lg:max-w-lg ${isCurrentUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span data-testid={`text-author-${id}`}>
            {isCurrentUser ? "You" : author}
          </span>
          <span data-testid={`text-timestamp-${id}`}>{timestamp}</span>
        </div>
        
        <div 
          className={`rounded-lg px-3 py-2 text-sm ${
            isCurrentUser 
              ? 'bg-primary text-primary-foreground' 
              : 'bg-muted text-foreground'
          }`}
          data-testid={`text-content-${id}`}
        >
          {content}
        </div>
      </div>
    </div>
  );
}