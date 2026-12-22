/**
 * FWCI for Zotero, by Frontier. MIT licence, see LICENSE.
 *
 * Loads two scripts into one scope: lib.js (what an item's identifier is, how OpenAlex is asked, how a figure is written;
 * plain functions with no Zotero in them, tested in test/) and plugin.js (the columns, the panel, the menus).
 */
var FrontierFwci;

function loadScripts(rootURI) {
  const scope = { Zotero, Services, ChromeUtils, IOUtils, PathUtils, setTimeout, clearTimeout, rootURI };
  scope.globalThis = scope;
  for (const file of ["content/lib.js", "content/plugin.js"]) {
    const url = rootURI + file;
    // Zotero 11 asks for the options form when a script is read from inside the plugin's own file.
    if (typeof Services.scriptloader.loadSubScriptWithOptions === "function") {
      Services.scriptloader.loadSubScriptWithOptions(url, { target: scope, allowUnsafeURL: true });
    } else {
      Services.scriptloader.loadSubScript(url, scope);
    }
  }
  return scope.FwciPlugin;
}

function install() {}

async function startup({ id, version, rootURI }) {
  await Zotero.initializationPromise;
  FrontierFwci = loadScripts(rootURI);
  Zotero.FrontierFwci = FrontierFwci;
  await FrontierFwci.start({ id, version, rootURI });
}

function onMainWindowLoad({ window }) {
  FrontierFwci?.windowOpened(window);
}

function onMainWindowUnload() {}

async function shutdown(_data, reason) {
  if (reason === APP_SHUTDOWN) {
    await FrontierFwci?.save();
    return;
  }
  await FrontierFwci?.stop();
  FrontierFwci = undefined;
  delete Zotero.FrontierFwci;
}

async function uninstall(_data, reason) {
  // The figures it kept are its own file in the data folder: gone with the plugin, kept through an upgrade.
  if (reason === ADDON_UNINSTALL) {
    try {
      await IOUtils.remove(PathUtils.join(Zotero.DataDirectory.dir, "frontier-fwci.json"), { ignoreAbsent: true });
    } catch (e) {
      Zotero.logError(e);
    }
  }
}
