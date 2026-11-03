<?php
// Modulo "Contattaci" del sito The Media Company.
// Gira solo sull'hosting di Register (con PHP): su GitHub Pages e sul Mac non si esegue,
// e lì il sito usa ancora l'indirizzo di prova di FormSubmit.
// Le mail le spedisce il server con la funzione mail() di PHP, come per Giardini di Sacrofano:
// in questo file non c'è e non deve mai esserci nessuna password.
// Il mittente è una casella del dominio, altrimenti molte poste scartano la mail.

const DESTINATARIO = 'segreteria@themediacompany.it';   // Michele 2/11/2026
const MITTENTE     = 'segreteria@themediacompany.it';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); echo json_encode(['success' => false]); exit; }

// il sito manda i dati come JSON; per sicurezza si accetta anche un modulo normale
$dati = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($dati)) { $dati = $_POST; }

// un robot compila anche il campo nascosto: si finge l'invio e non si spedisce nulla
if (!empty($dati['_honey']) || !empty($dati['sito_web'])) { echo json_encode(['success' => true]); exit; }

$riga = function ($k, $max) use ($dati) {
  return trim(mb_substr(str_replace(["\r", "\n"], ' ', (string)($dati[$k] ?? '')), 0, $max));
};
$nome        = $riga('nome', 80);
$azienda     = $riga('azienda', 120);
$telefono    = $riga('telefono', 40);
$richiesta   = $riga('richiesta', 160);
$appuntamento= $riga('appuntamento_in_sede', 160);
$privacy     = $riga('informativa_privacy', 80);
$pagina      = $riga('pagina', 200);
$email       = filter_var(trim((string)($dati['email'] ?? '')), FILTER_VALIDATE_EMAIL);
$messaggio   = trim(mb_substr((string)($dati['messaggio'] ?? ''), 0, 4000));

if ($nome === '' || !$email || $privacy === '') {
  http_response_code(422); echo json_encode(['success' => false, 'errore' => 'campi']); exit;
}

$oggetto = 'Nuovo contatto dal sito · ' . ($richiesta !== '' ? $richiesta : 'richiesta') . ' · ' . $nome;
$testo = "Nuova richiesta dal sito The Media Company\n\n"
       . "Nome: $nome\n"
       . "Azienda: " . ($azienda !== '' ? $azienda : '—') . "\n"
       . "Email: $email\n"
       . "Telefono: " . ($telefono !== '' ? $telefono : '—') . "\n"
       . "Richiesta: " . ($richiesta !== '' ? $richiesta : '—') . "\n"
       . "Appuntamento in sede: " . ($appuntamento !== '' ? $appuntamento : 'No') . "\n\n"
       . "Messaggio:\n" . ($messaggio !== '' && $messaggio !== '—' ? $messaggio : '(nessun messaggio)') . "\n\n"
       . "Informativa privacy: $privacy\n"
       . "Pagina: " . ($pagina !== '' ? $pagina : '—') . "\n"
       . "Inviata il " . date('d/m/Y H:i') . "\n";
$intest = "From: The Media Company <" . MITTENTE . ">\r\n"
        . "Reply-To: $email\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=utf-8\r\n"
        . "Content-Transfer-Encoding: 8bit\r\n";

$ok = mail(DESTINATARIO, '=?UTF-8?B?' . base64_encode($oggetto) . '?=', $testo, $intest, '-f' . MITTENTE);
if (!$ok) { http_response_code(500); }
echo json_encode(['success' => (bool)$ok]);
