import { Suspense, lazy, useState } from "react";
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

const AssetShowcaseTest = lazy(() => import("./ui/AssetShowcaseTest"));

export default function App() {
  const isAssetPreview =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("preview") === "assets";
  const [loading, setLoading] = useState(true);
  const reducedMotion = useReducedMotion();

  useUniverseMotion(!loading && !isAssetPreview, reducedMotion);

  if (isAssetPreview) {
    return (
      <Suspense fallback={null}>
        <AssetShowcaseTest />
      </Suspense>
    );
  }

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
