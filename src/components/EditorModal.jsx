import { useState, useEffect } from 'react';

function serializeConfigFile(config, hideEditorButtonOnExport) {
  const exported = {
    ...config,
    mostrarBotonEditor: !hideEditorButtonOnExport,
  };
  return `/**
 * CONFIGURACIÓN DE LA CARTA
 * ------------------------------------------------------------------
 * Archivo generado desde el personalizador de la página.
 * Puedes reemplazar src/cartaConfig.js con este contenido.
 */
export const cartaConfig = ${JSON.stringify(exported, null, 2)};
`;
}

export function EditorModal({ config, onSave, onReset, onClose }) {
  const [draft, setDraft] = useState(config);
  const [copied, setCopied] = useState(false);
  const [hideEditorInExport, setHideEditorInExport] = useState(true);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  const updateField = (field, value) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const updateMusicField = (screen, field, value) => {
    setDraft((prev) => ({
      ...prev,
      musica: {
        ...prev.musica,
        [screen]: {
          ...prev.musica?.[screen],
          [field]: value,
        },
      },
    }));
  };

  const handleApply = (e) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  const handleDownload = () => {
    onSave(draft);
    const content = serializeConfigFile(draft, hideEditorInExport);
    const blob = new Blob([content], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'cartaConfig.js';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCopy = async () => {
    onSave(draft);
    const content = serializeConfigFile(draft, hideEditorInExport);
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="editor-backdrop" role="dialog" aria-modal="true" aria-labelledby="editor-title">
      <div className="editor-panel">
        <header className="editor-header">
          <div>
            <span className="editor-kicker">Modo Personalización</span>
            <h2 id="editor-title">Edita tu carta, contraseña y música</h2>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Cerrar personalizador"
          >
            ✕
          </button>
        </header>

        <form className="editor-form" onSubmit={handleApply}>
          <section className="editor-section">
            <h3>Seguridad y pantalla de inicio</h3>
            <div className="editor-grid">
              <label className="field">
                <span>Contraseña (números para teclado, o texto)</span>
                <input
                  type="text"
                  value={draft.contrasena}
                  onChange={(e) => updateField('contrasena', e.target.value)}
                  placeholder="Ej: 060726"
                  required
                />
              </label>

              <label className="field">
                <span>Título de la pantalla de inicio</span>
                <input
                  type="text"
                  value={draft.tituloSobre}
                  onChange={(e) => updateField('tituloSobre', e.target.value)}
                  placeholder="Ingresar contraseña uwu"
                />
              </label>

              <label className="field field-full">
                <span>Pista opcional (déjala vacía si no quieres pista)</span>
                <input
                  type="text"
                  value={draft.pistaContrasena}
                  onChange={(e) => updateField('pistaContrasena', e.target.value)}
                  placeholder="Ej: Nuestra fecha especial..."
                />
              </label>
            </div>
          </section>

          <section className="editor-section">
            <h3>Modo de carta</h3>
            <div className="editor-grid">
              <label className="field field-full checkbox-field">
                <input
                  type="checkbox"
                  checked={draft.usarImagenCartaFinal !== false}
                  onChange={(e) => updateField('usarImagenCartaFinal', e.target.checked)}
                />
                <span>Mostrar tu carta lista como imagen exacta (carta-final.jpg)</span>
              </label>

              {draft.usarImagenCartaFinal === false ? (
                <>
                  <label className="field">
                    <span>Título principal de la carta</span>
                    <input
                      type="text"
                      value={draft.tituloCarta}
                      onChange={(e) => updateField('tituloCarta', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>Etiqueta de fecha</span>
                    <input
                      type="text"
                      value={draft.fechaEtiqueta}
                      onChange={(e) => updateField('fechaEtiqueta', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>Saludo inicial</span>
                    <input
                      type="text"
                      value={draft.saludo}
                      onChange={(e) => updateField('saludo', e.target.value)}
                    />
                  </label>

                  <label className="field field-full">
                    <span>Cuerpo de tu carta</span>
                    <textarea
                      rows={6}
                      value={draft.textoCarta}
                      onChange={(e) => updateField('textoCarta', e.target.value)}
                      placeholder="Escribe aquí tu carta..."
                    />
                  </label>

                  <label className="field">
                    <span>Despedida</span>
                    <input
                      type="text"
                      value={draft.despedida}
                      onChange={(e) => updateField('despedida', e.target.value)}
                    />
                  </label>

                  <label className="field">
                    <span>Tu firma / nombre</span>
                    <input
                      type="text"
                      value={draft.remitente}
                      onChange={(e) => updateField('remitente', e.target.value)}
                    />
                  </label>
                </>
              ) : null}

              <label className="field field-full checkbox-field">
                <input
                  type="checkbox"
                  checked={draft.mostrarNieve}
                  onChange={(e) => updateField('mostrarNieve', e.target.checked)}
                />
                <span>Mostrar nieve / destellos cayendo</span>
              </label>
            </div>
          </section>

          <section className="editor-section">
            <h3>Música de fondo</h3>
            <div className="editor-grid">
              <label className="field field-full checkbox-field">
                <input
                  type="checkbox"
                  checked={draft.musica?.activa !== false}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      musica: { ...prev.musica, activa: e.target.checked },
                    }))
                  }
                />
                <span>Activar música en bucle para ambas pantallas</span>
              </label>

              <label className="field">
                <span>Canción inicio (ID YouTube)</span>
                <input
                  type="text"
                  value={draft.musica?.inicio?.youtubeId || ''}
                  onChange={(e) => updateMusicField('inicio', 'youtubeId', e.target.value)}
                />
              </label>

              <label className="field">
                <span>MP3 local inicio (opcional)</span>
                <input
                  type="text"
                  value={draft.musica?.inicio?.archivoLocal || ''}
                  onChange={(e) => updateMusicField('inicio', 'archivoLocal', e.target.value)}
                  placeholder="/musica/inicio.mp3"
                />
              </label>

              <label className="field">
                <span>Canción carta (ID YouTube)</span>
                <input
                  type="text"
                  value={draft.musica?.carta?.youtubeId || ''}
                  onChange={(e) => updateMusicField('carta', 'youtubeId', e.target.value)}
                />
              </label>

              <label className="field">
                <span>MP3 local carta (opcional)</span>
                <input
                  type="text"
                  value={draft.musica?.carta?.archivoLocal || ''}
                  onChange={(e) => updateMusicField('carta', 'archivoLocal', e.target.value)}
                  placeholder="/musica/carta.mp3"
                />
              </label>
            </div>
          </section>

          <section className="editor-export-box">
            <label className="checkbox-field">
              <input
                type="checkbox"
                checked={hideEditorInExport}
                onChange={(e) => setHideEditorInExport(e.target.checked)}
              />
              <span>Ocultar el botón de editor en el archivo descargado (listo para enviar)</span>
            </label>
            <p className="editor-hint">
              Al aplicar, tus cambios se guardan en este navegador para que pruebes el boceto.
              Para guardarlos de forma permanente en el código, descarga <code>cartaConfig.js</code> y
              reemplaza el archivo en <code>src/cartaConfig.js</code>.
            </p>
          </section>

          <footer className="editor-actions">
            <button type="button" className="btn-ghost" onClick={onReset}>
              Restaurar boceto original
            </button>
            <div className="editor-actions-right">
              <button type="button" className="btn-secondary" onClick={handleCopy}>
                {copied ? '¡Copiado!' : 'Copiar config'}
              </button>
              <button type="button" className="btn-secondary" onClick={handleDownload}>
                Descargar cartaConfig.js
              </button>
              <button type="submit" className="btn-primary">
                Aplicar vista previa
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
