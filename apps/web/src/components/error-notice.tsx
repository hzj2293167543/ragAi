import { Alert } from "./ui/alert";

interface ErrorNoticeProps {
  message: string | null;
}

export function ErrorNotice({ message }: ErrorNoticeProps) {
  if (!message) {
    return null;
  }

  return <Alert variant="destructive">{message}</Alert>;
}
