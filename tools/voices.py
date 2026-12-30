"""Records the radio voices once, on the developer's machine. The program only plays them, so it works offline.
   python3 tools/voices.py <folder with the voice models> [no] [en]   writes app/voice_no.js and app/voice_en.js
   Norwegian: Piper, voice "talesyntese" (National Library of Norway, CC0). English: Kokoro 82M, voice bm_george (Apache 2.0). Both are computer voices, not anybody we know."""
import sys, json, subprocess, base64, io, wave, numpy as np
D = sys.argv[1]; R = json.loads(subprocess.check_output(['node', '-e', "const S=require('./app/speech.js');console.log(JSON.stringify([S.pieces().map(p=>[p,S.one(p)]),S.NAMES]))"]))
from piper_tts import PiperVoice, SynthesisConfig
from kokoro_onnx import Kokoro
no = PiperVoice.load(f'{D}/no-talesyntese-medium.onnx', config_path=f'{D}/no-talesyntese-medium.onnx.json'); en = Kokoro(f'{D}/kokoro-v1.0.onnx', f'{D}/voices-v1.0.bin')
SOUND = {'Florø': 'flˈuːɹɜː', 'Kinn': 'kˈɪn', 'Sløvåg': 'slˈɜːvɔːɡ', 'Årdal': 'ˈɔːdɑːl', 'Falcon': 'fˈælkən', 'Voith': 'fˈɔɪt'}
def trim(a, r):
    a = np.asarray(a, float); e = np.convolve(np.abs(a), np.ones(r // 100) / (r // 100), 'same'); k = np.where(e > e.max() * .012)[0]; a = a[max(0, k[0] - r // 22):k[-1] + r // 16]; n = r // 200; a[:n] *= np.linspace(0, 1, n); a[-n:] *= np.linspace(1, 0, n)
    v = np.sqrt(np.mean(a[np.abs(a) > .05 * np.abs(a).max()] ** 2)); return np.clip(a / v * .16, -.98, .98)
def pack(a, r):
    b = io.BytesIO(); w = wave.open(b, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(r); w.writeframes((a * 32767).astype('<i2').tobytes()); w.close()
    return subprocess.run(['ffmpeg', '-v', 'error', '-f', 'wav', '-i', '-', '-ac', '1', '-ar', '16000', '-c:a', 'libopus', '-b:a', '13k', '-application', 'voip', '-map_metadata', '-1', '-f', 'ogg', '-'], input=b.getvalue(), capture_output=True, check=True).stdout
def norsk(t): t = t.replace('Baugpropell', '[[bˈæʉɡprupˌɛl]]').replace('Voith', 'Foit'); c = np.concatenate([np.frombuffer(x.audio_int16_bytes, '<i2') for x in no.synthesize(t + ('' if t[-1] in '.!' else '.'), SynthesisConfig(length_scale=1.1, noise_scale=.5, noise_w_scale=.6))]) / 32768; return trim(c, 22050), 22050
def english(t, name=False):
    a, r = en.create(SOUND[t] + '.' if name else t[0].upper() + t[1:] + ('' if t[-1] in '.!' else '.'), voice='bm_george', speed=1.12, lang='en-gb', is_phonemes=name); return trim(a, r), r
if __name__ == '__main__':
    for k in sys.argv[2:] or ['no', 'en']:
        V = {e: base64.b64encode(pack(*(norsk(n) if k == 'no' else english(e)))).decode() for e, n in R[0]}; V.update({x: base64.b64encode(pack(*(norsk(x) if k == 'no' else english(x, True)))).decode() for x in R[1]})
        s = '/* Recorded by tools/voices.py. Do not change by hand */\n(window.VOICES = window.VOICES || {}).' + k + ' = ' + json.dumps(V, ensure_ascii=False) + ';\n'; open(f'app/voice_{k}.js', 'w').write(s); print(k, len(V), 'pieces', len(s) // 1024, 'kB')
