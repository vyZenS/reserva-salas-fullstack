import { PublicClientApplication } from "@azure/msal-browser";
import { Client } from "@microsoft/microsoft-graph-client";

const msalConfig = {
    auth: {
        clientId: import.meta.env.VITE_MS_CLIENT_ID,
        authority: "https://login.microsoftonline.com/common",
        redirectUri: window.location.origin,
    },
    cache: {
        cacheLocation: "sessionStorage",
        storeAuthStateInCookie: false,
    }
};

const loginRequest = {
    scopes: ["User.Read", "Calendars.ReadWrite"],
};

let msalInstance = null;

// Inicializar MS solo cuando se necesite (fallback seguro si no hay clientId configurado)
async function getMsalInstance() {
    if (!import.meta.env.VITE_MS_CLIENT_ID) {
        throw new Error("Integración con Outlook no configurada. Define VITE_MS_CLIENT_ID en frontend/.env para habilitarla.");
    }
    if (!msalInstance) {
        msalInstance = new PublicClientApplication(msalConfig);
        await msalInstance.initialize();
    }
    return msalInstance;
}

// Sign in y obtención de token
export async function signInAndGetToken() {
    try {
        const instance = await getMsalInstance();
        const response = await instance.loginPopup(loginRequest);
        instance.setActiveAccount(response.account);
        return response.accessToken;
    } catch (error) {
        console.error("Error durante el login:", error);
        throw error;
    }
}

// Obtener token para llamadas posteriores
export async function getToken() {
    const instance = await getMsalInstance();
    let account = instance.getActiveAccount();

    if (!account) {
        const accounts = await instance.getAllAccounts();
        if (accounts.length > 0) {
            instance.setActiveAccount(accounts[0]);
            account = accounts[0];
        }
    }

    if (!account) {
        throw new Error("No hay cuenta activa");
    }

    try {
        const response = await instance.acquireTokenSilent({
            ...loginRequest,
            account: account,
        });
        return response.accessToken;
    } catch (error) {
        console.warn("Token silencioso falló, intentando con popup", error);
        const response = await instance.loginPopup(loginRequest);
        return response.accessToken;
    }
}

// Cliente Graph
export function getGraphClient(accessToken) {
    return Client.init({
        authProvider: (done) => done(null, accessToken)
    });
}

// Sign Out
export async function signOut() {
    const instance = await getMsalInstance();

    try {
        await instance.logoutPopup({
            mainWindowRedirectUri: null,
            account: instance.getActiveAccount()
        });
    } catch (error) {
        console.error("Error durante el logout:", error);
    } finally {
        sessionStorage.removeItem('outlookAccessToken');
    }
}




