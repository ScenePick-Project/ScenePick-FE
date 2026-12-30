import Navbar from "./Navbar.tsx";
import { Outlet } from "react-router-dom";
import Footer from "./Footer.tsx";

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-screen-xl flex-1 px-4 pb-4 pt-16 md:pt-[76px]">
        <Outlet />
      </main>

      <Footer />
    </div>
  );
}
