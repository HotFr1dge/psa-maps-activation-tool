import { generateKey, isValidVin, KeygenError, readMapCode, VIN_LENGTH } from '../src/index.ts';

const messages = {
	en: {
		title: 'Map update activation key',
		lead: 'For Citroën, Peugeot and DS navigation systems: RT6, SMEG, SMEG+ and SMEG IV2.',
		vinLabel: 'VIN',
		vinHint: '17 characters, from the registration certificate (field E).',
		vinCount: (count: number) => `${count} / ${VIN_LENGTH} characters`,
		vinInvalid: 'Invalid VIN: use letters A-Z (without I, O, Q) and digits.',
		fileLabel: 'CCT.DAT.inf file',
		fileDrop: 'Choose or drop the file here',
		fileInvalid: 'This file does not look like CCT.DAT.inf.',
		whereSummary: 'Where do I find it?',
		codeLabel: 'Map code',
		codeHint: 'Filled in from the file, or type the first 8 characters of CCT.DAT.inf.',
		codeInvalid: 'The map code has 8 characters, without spaces.',
		keyLabel: 'Activation key',
		copy: 'Copy',
		copied: 'Copied to the clipboard.',
		copyFailed: 'Could not copy; select the key and copy it manually.',
		privacy: 'Everything runs in your browser: the file and the VIN are not sent anywhere.',
		disclaimer:
			'This software is provided "as is". The user is solely responsible for using it in accordance with the law of their jurisdiction.',
	},
	pl: {
		title: 'Klucz aktywacyjny aktualizacji map',
		lead: 'Do nawigacji Citroëna, Peugeota i DS: RT6, SMEG, SMEG+ i SMEG IV2.',
		vinLabel: 'Numer VIN',
		vinHint: '17 znaków, z dowodu rejestracyjnego (pole E).',
		vinCount: (count: number) => `${count} / ${VIN_LENGTH} znaków`,
		vinInvalid: 'Niepoprawny VIN: dozwolone są litery A-Z (bez I, O, Q) i cyfry.',
		fileLabel: 'Plik CCT.DAT.inf',
		fileDrop: 'Wybierz lub upuść plik tutaj',
		fileInvalid: 'Ten plik nie wygląda na CCT.DAT.inf.',
		whereSummary: 'Gdzie go znaleźć?',
		codeLabel: 'Kod mapy',
		codeHint: 'Uzupełnia się z pliku albo wpisz pierwsze 8 znaków CCT.DAT.inf.',
		codeInvalid: 'Kod mapy ma 8 znaków, bez spacji.',
		keyLabel: 'Klucz aktywacyjny',
		copy: 'Kopiuj',
		copied: 'Skopiowano do schowka.',
		copyFailed: 'Nie udało się skopiować; zaznacz klucz i skopiuj ręcznie.',
		privacy: 'Wszystko działa w przeglądarce: plik i numer VIN nie są nigdzie wysyłane.',
		disclaimer:
			'To oprogramowanie jest dostarczane „takie, jakie jest”. Użytkownik ponosi wyłączną odpowiedzialność za korzystanie z niego zgodnie z prawem obowiązującym w jego jurysdykcji.',
	},
};

type Lang = keyof typeof messages;
type Messages = (typeof messages)[Lang];
type StaticKey = { [K in keyof Messages]: Messages[K] extends string ? K : never }[keyof Messages];

function element<T extends HTMLElement>(id: string, type: new () => T): T {
	const found = document.getElementById(id);
	if (!(found instanceof type)) {
		throw new Error(`Missing #${id}`);
	}
	return found;
}

const vinInput = element('vin', HTMLInputElement);
const vinHint = element('vin-hint', HTMLElement);
const fileInput = element('file', HTMLInputElement);
const drop = element('drop', HTMLLabelElement);
const fileName = element('file-name', HTMLElement);
const codeInput = element('code', HTMLInputElement);
const codeHint = element('code-hint', HTMLElement);
const keyOutput = element('key', HTMLOutputElement);
const copyButton = element('copy', HTMLButtonElement);
const message = element('message', HTMLElement);

let lang: Lang = navigator.language.toLowerCase().startsWith('pl') ? 'pl' : 'en';
let loadedFile: string | null = null;
let fileError = false;

function t(): Messages {
	return messages[lang];
}

function setHint(target: HTMLElement, text: string, isError: boolean): void {
	target.textContent = text;
	target.classList.toggle('error', isError);
}

function setLanguage(next: Lang): void {
	lang = next;
	document.documentElement.lang = next;
	document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
		const key = node.dataset.i18n as StaticKey;
		node.textContent = t()[key];
	});
	document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
		button.setAttribute('aria-pressed', String(button.dataset.lang === next));
	});
	document.title = t().title;
	if (loadedFile !== null) {
		fileName.textContent = loadedFile;
	}
	message.textContent = '';
	update();
}

function update(): void {
	const vin = vinInput.value.trim().toUpperCase();
	const code = codeInput.value.trim();
	const vinOk = isValidVin(vin);
	const codeOk = code.length > 0 && !/\s/.test(code) && code.length === 8;

	if (vin.length === 0) {
		setHint(vinHint, t().vinHint, false);
	} else if (vin.length < VIN_LENGTH && /^[A-HJ-NPR-Z0-9]*$/.test(vin)) {
		setHint(vinHint, t().vinCount(vin.length), false);
	} else {
		setHint(vinHint, vinOk ? t().vinCount(vin.length) : t().vinInvalid, !vinOk);
	}
	vinInput.setAttribute('aria-invalid', String(vin.length === VIN_LENGTH && !vinOk));

	if (fileError) {
		setHint(codeHint, t().fileInvalid, true);
	} else if (code.length === 8 && !codeOk) {
		setHint(codeHint, t().codeInvalid, true);
	} else {
		setHint(codeHint, t().codeHint, false);
	}

	let key: string | null = null;
	if (vinOk && codeOk) {
		try {
			key = generateKey({ vin, mapCode: code });
		} catch (error) {
			if (!(error instanceof KeygenError)) {
				throw error;
			}
			if (error.code === 'INVALID_MAP_CODE') {
				setHint(codeHint, t().codeInvalid, true);
			}
		}
	}
	codeInput.setAttribute('aria-invalid', String(code.length === 8 && key === null && vinOk));

	keyOutput.textContent = key ?? '—';
	copyButton.disabled = key === null;
	if (key === null) {
		message.textContent = '';
	}
}

async function loadFile(file: File): Promise<void> {
	loadedFile = file.name;
	fileName.textContent = file.name;
	drop.classList.add('loaded');
	try {
		codeInput.value = readMapCode(new Uint8Array(await file.slice(0, 8).arrayBuffer()));
		fileError = false;
	} catch {
		codeInput.value = '';
		fileError = true;
	}
	update();
}

vinInput.addEventListener('input', () => {
	const start = vinInput.selectionStart;
	vinInput.value = vinInput.value.toUpperCase();
	vinInput.setSelectionRange(start, start);
	update();
});

codeInput.addEventListener('input', () => {
	fileError = false;
	update();
});

fileInput.addEventListener('change', () => {
	const file = fileInput.files?.[0];
	if (file) {
		void loadFile(file);
	}
});

drop.addEventListener('dragover', (event) => {
	event.preventDefault();
	drop.classList.add('dragover');
});
drop.addEventListener('dragleave', () => {
	drop.classList.remove('dragover');
});
drop.addEventListener('drop', (event) => {
	event.preventDefault();
	drop.classList.remove('dragover');
	const file = event.dataTransfer?.files[0];
	if (file) {
		void loadFile(file);
	}
});

copyButton.addEventListener('click', () => {
	const key = keyOutput.textContent;
	navigator.clipboard.writeText(key).then(
		() => {
			message.textContent = t().copied;
			message.className = 'hint ok';
		},
		() => {
			message.textContent = t().copyFailed;
			message.className = 'hint error';
		},
	);
});

document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
	button.addEventListener('click', () => {
		setLanguage(button.dataset.lang === 'pl' ? 'pl' : 'en');
	});
});

document.getElementById('form')?.addEventListener('submit', (event) => {
	event.preventDefault();
});

setLanguage(lang);
