import logo from '../assets/gameora.png'

export default function BrandPanel() {
  return (
    <aside className="relative isolate flex flex-col justify-between overflow-hidden p-5 text-white md:px-[10%] md:py-12">
      <div className="mx-auto w-[220px] overflow-hidden rounded-xl bg-white md:w-full">
        <img src={logo} alt="Gameora — Discover. Book. Play." />
      </div>
      <div className="mt-16 hidden md:block">
        <small className="text-blue-100 before:mr-3 before:inline-block before:size-2 before:rounded-full before:bg-green-400">Your next game is closer</small>
        <h2 className="mt-5 mb-3 text-[clamp(30px,4vw,47px)] leading-tight font-bold tracking-tighter">Manage your venue.<br/><span className="text-[#51d65c]">Grow your game.</span></h2>
        <p className="max-w-96 text-lg text-blue-100">Track bookings, manage time slots and keep your grounds ready for play.</p>
      </div>
      <div className="mt-14 mb-3 hidden text-center text-blue-200 md:block" aria-hidden="true">
        <div className="orbit"><i/><i/><b>✦</b></div>
        <small>Ready, set, play</small>
      </div>
      <footer className="hidden text-sm md:block">Discover <span className="mx-2 text-green-400">•</span> Book <span className="mx-2 text-green-400">•</span> Play</footer>
    </aside>
  )
}
