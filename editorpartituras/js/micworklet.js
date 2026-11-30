// Fase 9: captura del micrófono para medir el retraso. Manda cada bloque de muestras con su fotograma
// del reloj de audio, así se sabe con precisión cuándo llegó cada golpe respecto al clic.
class PtCapture extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch && ch.length) {
      const copy = new Float32Array(ch);
      this.port.postMessage({ f: currentFrame, d: copy }, [copy.buffer]);
    }
    return true;
  }
}
registerProcessor("pt-capture", PtCapture);
