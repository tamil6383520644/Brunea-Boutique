import React from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function MainLayout({ children }) {
  return (
    <>
      <Navbar />
      <main className="page-transition-wrap" style={{ paddingTop: "var(--header-offset, 84px)" }}>
        {children}
      </main>
      <Footer />
    </>
  );
}
