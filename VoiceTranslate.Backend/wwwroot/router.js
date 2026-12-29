const JOIN_PATH = /^\/join\/([A-Za-z0-9]{1,8})\/?$/;
const ROOM_PATH = /^\/room\/([A-Za-z0-9-]{1,64})\/?$/;

const listeners = [];

export function parseRoute(pathname) {
    if (pathname === "" || pathname === "/" || pathname === "/frontend.html") {
        return { name: "home", params: {} };
    }

    const join = JOIN_PATH.exec(pathname);
    if (join) {
        return { name: "join", params: { code: join[1].toUpperCase() } };
    }

    const room = ROOM_PATH.exec(pathname);
    if (room) {
        return { name: "room", params: { roomId: room[1] } };
    }

    return { name: "not-found", params: {} };
}

export function getCurrentRoute() {
    return parseRoute(location.pathname);
}

export function onRouteChange(listener) {
    listeners.push(listener);
}

export function navigate(path) {
    history.pushState({}, "", path);
    notify();
}

function notify() {
    const route = getCurrentRoute();
    listeners.forEach(listener => listener(route));
}

window.addEventListener("popstate", notify);
