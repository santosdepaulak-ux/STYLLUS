export type InstallGuide = {
  title: string;
  steps: string[];
};

export function isStandaloneDisplay(input: {
  displayModeStandalone: boolean;
  iosStandalone?: boolean;
}) {
  return input.displayModeStandalone || input.iosStandalone === true;
}

export function isIosDevice(userAgent: string, platform: string, maxTouchPoints: number) {
  return /iPad|iPhone|iPod/.test(userAgent) || (platform === "MacIntel" && maxTouchPoints > 1);
}

export function installGuide(userAgent: string, platform: string, maxTouchPoints: number): InstallGuide {
  const ua = userAgent;
  const ios = isIosDevice(ua, platform, maxTouchPoints);
  const android = /Android/i.test(ua);
  const samsung = /SamsungBrowser/i.test(ua);
  const firefox = /Firefox|FxiOS/i.test(ua);
  const edge = /Edg\//i.test(ua);
  const chrome = /Chrome|CriOS|Chromium/i.test(ua) && !edge && !samsung;
  const safari = /Safari/i.test(ua) && !chrome && !edge && !firefox && !samsung;

  if (ios) {
    return {
      title: "Adicionar à tela inicial",
      steps: [
        "Toque no botão Compartilhar do navegador.",
        "Toque em Adicionar à Tela de Início.",
        "Confirme em Adicionar.",
      ],
    };
  }

  if (android && samsung) {
    return {
      title: "Adicionar à tela inicial",
      steps: [
        "Toque no menu do Samsung Internet.",
        "Toque em Adicionar página a e depois em Tela inicial.",
      ],
    };
  }

  if (android && firefox) {
    return {
      title: "Adicionar à tela inicial",
      steps: [
        "Toque no menu do Firefox.",
        "Toque em Instalar ou em Adicionar à tela inicial.",
      ],
    };
  }

  if (android) {
    return {
      title: "Adicionar à tela inicial",
      steps: [
        "Toque no menu do navegador.",
        "Toque em Instalar aplicativo ou em Adicionar à tela inicial.",
      ],
    };
  }

  if (safari) {
    return {
      title: "Adicionar ao Dock",
      steps: [
        "No Safari, abra o menu Arquivo.",
        "Escolha Adicionar ao Dock.",
      ],
    };
  }

  if (firefox) {
    return {
      title: "Adicionar à tela inicial",
      steps: [
        "Abra o menu do Firefox.",
        "Se aparecer Instalar, confirme. No computador, Chrome, Edge e Safari também colocam o atalho.",
      ],
    };
  }

  return {
    title: "Adicionar à tela inicial",
    steps: [
      "Abra o menu do navegador.",
      "Escolha Instalar SUA MARCA ou Adicionar à tela inicial.",
    ],
  };
}
