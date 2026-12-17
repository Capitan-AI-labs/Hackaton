import "./estilos.css";
import "./fuente";
import { Composition } from "remotion";
import { LaMaquina } from "./LaMaquina";
import { PROPS_UN_TOQUE, UnToque } from "./UnToque";

export function Raiz() {
  return (
    <>
      <Composition id="UnToque" component={UnToque} durationInFrames={1050} fps={30} width={1080} height={1920} defaultProps={PROPS_UN_TOQUE} />
      <Composition id="LaMaquina" component={LaMaquina} durationInFrames={1800} fps={30} width={1920} height={1080} />
    </>
  );
}
