/** Gagal memuat: tetap di halaman ini dan coba lagi, tanpa dilempar ke layar masuk. */
export default function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="grid min-h-screen place-items-center bg-paper p-8">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold">Belum bisa memuat</h1>
        <p role="alert" className="mt-3 text-danger">{message}</p>
        <button type="button" className="btn btn-primary mt-6" onClick={onRetry}>Coba lagi</button>
      </div>
    </main>
  );
}
