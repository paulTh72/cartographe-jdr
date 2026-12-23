/**
 * catalogue-dialog.styles
 * Styles de la fenêtre « Catalogue » : au milieu de l'écran sur ordinateur, tout l'écran sur téléphone.
 */
export const CATALOGUE_DIALOG_STYLES = `
#dCatalogue .dlg{display:grid;grid-template:"head head" auto "families cards" minmax(0,1fr) / 210px minmax(0,1fr);width:min(1060px,100%);height:min(780px,100%);padding:0;overflow:hidden;outline:0}
.cat-head{grid-area:head;display:flex;align-items:center;gap:8px;padding:12px;border-bottom:1px solid var(--line)}
.cat-head .txt{flex:1}
.cat-head .ib{flex:none;width:44px;height:44px}
#catalogueFamilies{grid-area:families;overflow:auto;padding:4px 8px 12px;border-right:1px solid var(--line)}
#catalogueFamilies button{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;min-height:42px;padding:0 10px;border:0;border-radius:9px;background:none;text-align:left}
#catalogueFamilies button:hover{background:var(--chip)}
#catalogueFamilies button.on{background:var(--acc);color:#0c1d20;font-weight:700}
#catalogueFamilies .cat-kind{margin-top:10px;font:600 15px Cinzel,serif}
#catalogueFamilies button:not(.cat-kind){padding-left:22px}
#catalogueFamilies small{font-size:13px;opacity:.7}
#catalogueCards{grid-area:cards;overflow:auto;padding:12px 16px 24px}
#catalogueCards .lab:not(:first-child){margin-top:16px}
.cat-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(100px,1fr));gap:8px}
@media(max-width:760px){
  #dCatalogue{padding:0}
  #dCatalogue .dlg{height:100%;max-height:none;border:0;border-radius:0;grid-template:"head" auto "families" auto "cards" minmax(0,1fr) / minmax(0,1fr)}
  .cat-head{padding:8px 6px 8px 10px}
  #catalogueFamilies{display:flex;gap:6px;padding:8px 10px;border-right:0;border-bottom:1px solid var(--line)}
  #catalogueFamilies small{display:none}
  #catalogueFamilies .cat-kind{margin:0;border:1px solid var(--acc)}
  #catalogueFamilies button,#catalogueFamilies button:not(.cat-kind){flex:none;width:auto;min-height:44px;padding:0 14px}
  #catalogueFamilies button:not(.on){background:var(--chip)}
  #catalogueCards{padding:8px 10px 24px}
}
`;
