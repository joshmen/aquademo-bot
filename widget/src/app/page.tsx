import { ChatWidget } from '@/components/ChatWidget';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-8 text-center">
      <h1 className="text-2xl font-bold text-slate-800">Demo del widget de chat</h1>
      <p className="mt-2 max-w-md text-slate-500">
        Esta es una vista generica para mostrar como lo veria un visitante en un sitio web.
        El chat aparece abajo a la derecha y se conecta al backend publico del chatbot.
      </p>
      <ChatWidget />
    </main>
  );
}
