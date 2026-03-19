import EventList from "@/components/EventList";

export default function Home() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">イベント一覧</h1>
      <EventList />
    </div>
  );
}
