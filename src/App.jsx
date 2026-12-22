import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { cartaConfig as defaultConfig } from './cartaConfig.js';
import { Snowfall } from './components/Snowfall.jsx';
import { EditorModal } from './components/EditorModal.jsx';
import { MusicPlayer } from './components/MusicPlayer.jsx';

const STORAGE_KEY = 'carta-navidad-dulce-draft-v4';

function loadInitialConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultConfig;
    const parsed = JSON.parse(raw);
    return {
      ...defaultConfig,
      ...parsed,
      musica: {
        ...defaultConfig.musica,
        ...(parsed.musica || {}),
        inicio: {
          ...defaultConfig.musica.inicio,
          ...(parsed.musica?.inicio || {}),
        },
        carta: {
          ...defaultConfig.musica.carta,
          ...(parsed.musica?.carta || {}),
        },
      },
    };
  } catch {
    return defaultConfig;
  }
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
];

export default function App() {
  const [config, setConfig] = useState(loadInitialConfig);
  const [enteredPin, setEnteredPin] = useState('');
  const [textPassword, setTextPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const [stage, setStage] = useState('locked'); // 'locked' | 'opening' | 'unlocked'
  const [editorOpen, setEditorOpen] = useState(false);
  const musicRef = useRef(null);

  const editorParamEnabled = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('editor') === '1';
  }, []);

  const canShowEditorButton = config.mostrarBotonEditor || editorParamEnabled;

  const expectedPassword = (config.contrasena || '').trim();
  const isNumericPin = /^\d+$/.test(expectedPassword);
  const pinLength = expectedPassword.length || 6;

  useEffect(() => {
    document.title = `Para ${config.destinatario || 'Axel'} — Carta`;
  }, [config.destinatario]);

  const paragraphs = useMemo(() => {
    return (config.textoCarta || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);
  }, [config.textoCarta]);

  const triggerShake = useCallback(() => {
    setShake(false);
    requestAnimationFrame(() => setShake(true));
  }, []);

  const unlockWithSuccess = useCallback(() => {
    setError('');
    // Cambiar la canción sincrónicamente dentro del toque del usuario (requerido en celulares)
    musicRef.current?.activateOnUserGesture('unlocked');
    setStage('opening');
    setTimeout(() => {
      setStage('unlocked');
    }, 380);
  }, []);

  const handleDigitPress = useCallback(
    (digit) => {
      if (stage !== 'locked' || editorOpen) return;
      if (enteredPin.length >= pinLength) return;

      const nextPin = enteredPin + digit;
      setEnteredPin(nextPin);
      if (error) setError('');

      if (nextPin.length === pinLength) {
        if (nextPin === expectedPassword) {
          unlockWithSuccess();
        } else {
          setError('Contraseña incorrecta, intenta de nuevo');
          triggerShake();
          setTimeout(() => {
            setEnteredPin('');
          }, 520);
        }
      }
    },
    [stage, editorOpen, enteredPin, pinLength, error, expectedPassword, unlockWithSuccess, triggerShake]
  );

  const handleBackspace = useCallback(() => {
    if (stage !== 'locked' || editorOpen) return;
    setEnteredPin((prev) => prev.slice(0, -1));
    if (error) setError('');
  }, [stage, editorOpen, error]);

  // Soporte de teclado físico para el PIN numérico
  useEffect(() => {
    if (stage !== 'locked' || !isNumericPin || editorOpen) return;
    const onKeyDown = (e) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigitPress(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        setEnteredPin('');
        setError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, isNumericPin, editorOpen, handleDigitPress, handleBackspace]);

  const handleTextUnlock = (e) => {
    e.preventDefault();
    const entered = textPassword.trim();
    if (!entered) {
      setError('Escribe la contraseña para abrir.');
      triggerShake();
      return;
    }
    if (entered !== expectedPassword) {
      setError('Contraseña incorrecta, intenta de nuevo');
      triggerShake();
      return;
    }
    unlockWithSuccess();
  };

  const handleLock = () => {
    musicRef.current?.activateOnUserGesture('locked');
    setStage('locked');
    setEnteredPin('');
    setTextPassword('');
    setError('');
  };

  const handleSaveConfig = (newConfig) => {
    setConfig(newConfig);
    setEnteredPin('');
    setTextPassword('');
    setError('');
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(newConfig));
    } catch {
      // Ignorar si el navegador bloquea localStorage
    }
  };

  const handleResetConfig = () => {
    setConfig(defaultConfig);
    setEnteredPin('');
    setTextPassword('');
    setError('');
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar
    }
    setEditorOpen(false);
  };

  return (
    <div className={`page-shell ${stage === 'unlocked' ? 'is-letter-view' : 'is-lock-view'}`}>
      <Snowfall enabled={config.mostrarNieve} />

      <MusicPlayer
        ref={musicRef}
        activeScreen={stage === 'unlocked' ? 'unlocked' : 'locked'}
        musicConfig={config.musica}
      />

      <main className="stage-container">
        {stage !== 'unlocked' ? (
          <section
            className={`lock-artboard ${stage === 'opening' ? 'is-opening' : ''}`}
            aria-label="Pantalla de contraseña"
          >
            <img
              src="./fondo-morado.png"
              alt=""
              className="lock-bg-img"
              draggable={false}
            />

            <div className="lock-overlay">
              <div className="lock-header-pill">
                <span className="lock-icon" aria-hidden="true">
                  🔒
                </span>
                <h1 className="lock-title">{config.tituloSobre || 'Ingresar contraseña uwu'}</h1>
              </div>

              {isNumericPin ? (
                <>
                  <div
                    className={`pin-dots-pill ${shake ? 'is-shaking' : ''}`}
                    onAnimationEnd={() => setShake(false)}
                    aria-label={`Contraseña de ${pinLength} dígitos, ${enteredPin.length} ingresados`}
                  >
                    {Array.from({ length: pinLength }).map((_, idx) => (
                      <span
                        key={idx}
                        className={`pin-dot ${idx < enteredPin.length ? 'is-filled' : ''}`}
                      />
                    ))}
                  </div>

                  {config.pistaContrasena ? (
                    <p className="password-hint-pill">{config.pistaContrasena}</p>
                  ) : null}

                  <div className="pin-error-slot" role="alert">
                    {error ? <span className="password-error-pill">{error}</span> : null}
                  </div>

                  <div className="keypad" role="group" aria-label="Teclado numérico">
                    {KEYPAD_ROWS.map((row, rowIdx) => (
                      <div key={rowIdx} className="keypad-row">
                        {row.map((digit) => (
                          <button
                            key={digit}
                            type="button"
                            className="keypad-btn"
                            onClick={() => handleDigitPress(digit)}
                          >
                            {digit}
                          </button>
                        ))}
                      </div>
                    ))}
                    <div className="keypad-row">
                      <span className="keypad-spacer" aria-hidden="true" />
                      <button
                        type="button"
                        className="keypad-btn"
                        onClick={() => handleDigitPress('0')}
                      >
                        0
                      </button>
                      <button
                        type="button"
                        className="keypad-btn keypad-btn-backspace"
                        onClick={handleBackspace}
                        aria-label="Borrar último dígito"
                        title="Borrar"
                      >
                        ⌫
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <form
                  className={`text-lock-form ${shake ? 'is-shaking' : ''}`}
                  onAnimationEnd={() => setShake(false)}
                  onSubmit={handleTextUnlock}
                  noValidate
                >
                  <div className="password-input-wrap">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={textPassword}
                      onChange={(e) => {
                        setTextPassword(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="Ingresa la contraseña..."
                      autoComplete="off"
                    />
                    <button
                      type="button"
                      className="toggle-vis-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                    >
                      {showPassword ? 'Ocultar' : 'Ver'}
                    </button>
                  </div>

                  {config.pistaContrasena ? (
                    <p className="password-hint-pill">{config.pistaContrasena}</p>
                  ) : null}

                  {error ? (
                    <p className="password-error-pill" role="alert">
                      {error}
                    </p>
                  ) : null}

                  <button type="submit" className="unlock-btn">
                    Abrir carta
                  </button>
                </form>
              )}
            </div>
          </section>
        ) : (
          <div className="letter-stage">
            {config.usarImagenCartaFinal !== false ? (
              <article className="letter-final-frame" aria-label="Carta">
                <img
                  src={config.imagenCartaFinal || './carta-final.jpg'}
                  alt="Carta de Navidad"
                  className="letter-final-img"
                  draggable={false}
                />
              </article>
            ) : (
              <article
                className="letter-artboard"
                style={{ backgroundImage: "url('./fondo-carta.jpg')" }}
                aria-label="Carta"
              >
                <div className="letter-scroll-zone">
                  <div className="letter-illustration-shield" aria-hidden="true" />

                  <header className="letter-header">
                    {config.fechaEtiqueta ? (
                      <span className="letter-date">{config.fechaEtiqueta}</span>
                    ) : null}
                    <h1 className="letter-title">{config.tituloCarta}</h1>
                  </header>

                  <div className="letter-body">
                    {config.saludo ? <p className="letter-salutation">{config.saludo}</p> : null}

                    {paragraphs.length > 0 ? (
                      paragraphs.map((paragraph, idx) => (
                        <p key={idx} className="letter-paragraph">
                          {paragraph.split('\n').map((line, lineIdx, arr) => (
                            <span key={lineIdx}>
                              {line}
                              {lineIdx < arr.length - 1 ? <br /> : null}
                            </span>
                          ))}
                        </p>
                      ))
                    ) : (
                      <p className="letter-empty">
                        (Este espacio está listo para tu carta. Abre «Personalizar carta» o edita{' '}
                        <code>src/cartaConfig.js</code> para escribir tu mensaje.)
                      </p>
                    )}

                    {config.posdata ? <div className="letter-postscript">{config.posdata}</div> : null}
                  </div>
                </div>

                <footer className="letter-signature-zone">
                  {config.despedida ? <p className="letter-farewell">{config.despedida}</p> : null}
                  {config.remitente ? <p className="letter-signature">{config.remitente}</p> : null}
                </footer>
              </article>
            )}

            <div className="letter-controls">
              <button type="button" className="relock-btn" onClick={handleLock}>
                Volver a bloquear
              </button>
            </div>
          </div>
        )}
      </main>

      {canShowEditorButton ? (
        <button
          type="button"
          className="floating-editor-btn"
          onClick={() => setEditorOpen(true)}
        >
          Personalizar carta y contraseña
        </button>
      ) : null}

      {editorOpen ? (
        <EditorModal
          config={config}
          onSave={handleSaveConfig}
          onReset={handleResetConfig}
          onClose={() => setEditorOpen(false)}
        />
      ) : null}
    </div>
  );
}
