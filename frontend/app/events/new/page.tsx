import EventForm from "@/components/EventForm";

export default function NewEventPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">新規イベント登録</h1>
      <EventForm />
    </div>
  );
}
