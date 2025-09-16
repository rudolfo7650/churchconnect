import { ChatMessage } from '../ChatMessage';

export default function ChatMessageExample() {
  return (
    <div className="space-y-4 p-4">
      <ChatMessage
        id="1"
        author="Pastor Michael"
        content="Good morning everyone! Looking forward to seeing you all at Sunday service."
        timestamp="9:30 AM"
        isCurrentUser={false}
      />
      <ChatMessage
        id="2"
        author="You"
        content="Thank you Pastor! See you there."
        timestamp="9:45 AM"
        isCurrentUser={true}
      />
    </div>
  );
}