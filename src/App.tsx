import { useState } from "react";
import LoadingScreen from "./ui/LoadingScreen";
import CustomCursor from "./ui/CustomCursor";
import ScrollProgress from "./ui/ScrollProgress";
import Navbar from "./ui/Navbar";
import GlobalCanvas from "./ui/GlobalCanvas";
import StationHud from "./ui/StationHud";
import LoreInterlude from "./ui/LoreInterlude";
import Hero from "./sections/Hero";
import About from "./sections/About";
import Experience from "./sections/Experience";
import Projects from "./sections/Projects";
import Skills from "./sections/Skills";
import Badges from "./sections/Badges";
import Contact from "./sections/Contact";
import Footer from "./sections/Footer";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { useUniverseMotion } from "./hooks/useUniverseMotion";

export default function App() {
  const [loading, setLoading] = useState(true);
  const reducedMotion = useReducedMotion();

  useUniverseMotion(!loading, reducedMotion);

  return (
    <>
      {loading && <LoadingScreen onDone={() => setLoading(false)} />}
      <CustomCursor />
      <ScrollProgress />
      <GlobalCanvas />
      <Navbar />
      <StationHud />
      <main>
        <Hero />
        <LoreInterlude chapterKey="about" />
        <About />
        <LoreInterlude chapterKey="projects" />
        <Projects />
        <LoreInterlude chapterKey="skills" />
        <Skills />
        <LoreInterlude chapterKey="badges" />
        <Badges />
        <LoreInterlude chapterKey="experience" />
        <Experience />
        <LoreInterlude chapterKey="contact" />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
