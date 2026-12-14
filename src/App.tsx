// Pantalla temporal del Hito 0: solo comprueba que React + Tailwind funcionan.
// Se reemplaza en el Hito 2 por el login y la navegación real.

const rangos = [
  { nombre: 'Newbie', color: 'bg-gray-400' },
  { nombre: 'Pupil', color: 'bg-green-500' },
  { nombre: 'Specialist', color: 'bg-cyan-400' },
  { nombre: 'Expert', color: 'bg-blue-500' },
  { nombre: 'Candidate Master', color: 'bg-purple-500' },
  { nombre: 'Master', color: 'bg-orange-400' },
  { nombre: 'Grandmaster', color: 'bg-red-500' },
]

function App() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-neutral-800 bg-neutral-900 p-8">
        <h1 className="text-2xl font-semibold">Linuxeros ICPC</h1>
        <p className="mt-2 text-neutral-400">
          Hola mundo — Vite + React + TypeScript + Tailwind funcionando.
        </p>

        <ul className="mt-6 space-y-2">
          {rangos.map((r) => (
            <li key={r.nombre} className="flex items-center gap-3 text-sm">
              <span className={`size-3 rounded-full ${r.color}`} />
              {r.nombre}
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}

export default App
