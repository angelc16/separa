import { Composition, Still } from "remotion";
import { FPS, TOTAL_FRAMES } from "./lib/timeline";
import { Miniatura } from "./separa/Miniatura";
import { SeparaVideo } from "./separa/SeparaVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="SeparaVideo"
        component={SeparaVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={FPS}
        width={1920}
        height={1080}
        defaultProps={{ demoUrl: "separa-five.vercel.app", repoUrl: "github.com/angelc16/separa" }}
      />
      <Still id="Miniatura" component={Miniatura} width={1920} height={1080} />
    </>
  );
};
