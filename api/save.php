<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Headers: Content-Type, X-Host-Secret');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') { http_response_code(204); exit; }

$dataFile = dirname(__DIR__) . '/data/data.json';
$secretFile = dirname(__DIR__) . '/data/host-secret.txt';
$secret = trim(@file_get_contents($secretFile));
if ($secret === '') $secret = 'senpegino-host-2026';

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
  echo json_encode(array('ok' => true, 'mode' => 'php', 'canSave' => true));
  exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
  http_response_code(405);
  echo json_encode(array('ok' => false, 'error' => 'method'));
  exit;
}

$hdr = isset($_SERVER['HTTP_X_HOST_SECRET']) ? $_SERVER['HTTP_X_HOST_SECRET'] : '';
if (!hash_equals($secret, $hdr)) {
  http_response_code(403);
  echo json_encode(array('ok' => false, 'error' => 'secret'));
  exit;
}

$raw = file_get_contents('php://input');
$json = json_decode($raw, true);
if (!is_array($json) || !isset($json['meta'])) {
  http_response_code(400);
  echo json_encode(array('ok' => false, 'error' => 'json'));
  exit;
}

$json['_ts'] = isset($json['_ts']) ? $json['_ts'] : round(microtime(true) * 1000);
$out = json_encode($json, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
if ($out === false || file_put_contents($dataFile, $out) === false) {
  http_response_code(500);
  echo json_encode(array('ok' => false, 'error' => 'write'));
  exit;
}

echo json_encode(array('ok' => true, 'ts' => $json['_ts']));
