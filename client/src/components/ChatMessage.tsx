import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { MoreHorizontal, Edit, Trash2, Check, X, Download, File } from "lucide-react";
import { useState } from "react";

interface ChatMessageProps {
  id: string;
  author: string;
  authorAvatar?: string;
  content: string;
  timestamp: string;
  isCurrentUser: boolean;
  isEdited?: boolean;
  attachmentUrl?: string;
  attachmentType?: string;
  onEdit?: (id: string, newContent: string) => void;
  onDelete?: (id: string) => void;
}

export function ChatMessage({
  id,
  author,
  authorAvatar,
  content,
  timestamp,
  isCurrentUser,
  isEdited,
  attachmentUrl,
  attachmentType,
  onEdit,
  onDelete
}: ChatMessageProps) {
  const initials = author.split(' ').map(n => n[0]).join('').toUpperCase();
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(content);

  const handleSaveEdit = () => {
    if (editContent.trim() && onEdit) {
      onEdit(id, editContent.trim());
      setIsEditing(false);
    }
  };

  const handleCancelEdit = () => {
    setEditContent(content);
    setIsEditing(false);
  };

  const handleDeleteMessage = () => {
    if (onDelete) {
      // TODO: Replace with shadcn AlertDialog for better UX
      if (confirm("Are you sure you want to delete this message?")) {
        onDelete(id);
      }
    }
  };

  const getFileIcon = (type?: string) => {
    if (!type) return <File className="w-4 h-4" />;
    if (type.startsWith('image/')) return <File className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  return (
    <div 
      className={`group flex gap-3 ${isCurrentUser ? 'flex-row-reverse' : 'flex-row'}`}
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
          {isEdited && (
            <span className="text-muted-foreground">(edited)</span>
          )}
        </div>
        
        <div className="relative">
          {/* Message Content */}
          <div 
            className={`relative rounded-lg px-3 py-2 text-sm ${
              isCurrentUser 
                ? 'bg-primary text-primary-foreground' 
                : 'bg-muted text-foreground'
            }`}
            data-testid={`text-content-${id}`}
          >
            {isEditing ? (
              <div className="space-y-2">
                <Input
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="text-sm"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSaveEdit();
                    }
                    if (e.key === 'Escape') {
                      handleCancelEdit();
                    }
                  }}
                  data-testid={`input-edit-${id}`}
                  autoFocus
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleSaveEdit} data-testid={`button-save-edit-${id}`}>
                    <Check className="w-3 h-3" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleCancelEdit} data-testid={`button-cancel-edit-${id}`}>
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ) : (
              <>
                {content}
                
                {/* File Attachment */}
                {attachmentUrl && (
                  <div className="mt-2 p-2 bg-background/50 rounded border">
                    <div className="flex items-center gap-2">
                      {getFileIcon(attachmentType)}
                      <span className="text-xs flex-1 truncate">
                        {attachmentUrl.split('/').pop()}
                      </span>
                      <Button 
                        size="sm" 
                        variant="ghost" 
                        onClick={() => window.open(attachmentUrl, '_blank')}
                        data-testid={`button-download-${id}`}
                      >
                        <Download className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Context Menu for Current User Messages */}
          {isCurrentUser && !isEditing && (
            <div className={`absolute top-0 ${isCurrentUser ? 'left-[-2rem]' : 'right-[-2rem]'} opacity-0 group-hover:opacity-100 transition-opacity`}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant="ghost" data-testid={`button-message-menu-${id}`}>
                    <MoreHorizontal className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align={isCurrentUser ? "start" : "end"}>
                  <DropdownMenuItem onClick={() => setIsEditing(true)} data-testid={`button-edit-message-${id}`}>
                    <Edit className="w-3 h-3 mr-2" />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={handleDeleteMessage} 
                    className="text-destructive"
                    data-testid={`button-delete-message-${id}`}
                  >
                    <Trash2 className="w-3 h-3 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}