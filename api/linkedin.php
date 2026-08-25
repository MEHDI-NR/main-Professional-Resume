<?php
header("Content-Type: application/json; charset=utf-8");
header("Cache-Control: no-store");

function fail($msg, $extra = []) {
  echo json_encode(array_merge(["ok" => false, "error" => $msg], $extra));
  exit;
}

$raw = isset($_GET["url"]) ? trim($_GET["url"]) : "";
if ($raw === "") fail("missing url");
if (!preg_match('#^https?://#i', $raw)) $raw = "https://" . ltrim($raw, "/");
$parts = parse_url($raw);
$host = isset($parts["host"]) ? strtolower($parts["host"]) : "";
if (!preg_match('/(^|\.)linkedin\.com$/', $host)) fail("only linkedin urls");

$ctx = stream_context_create([
  "http" => [
    "method" => "GET",
    "timeout" => 12,
    "header" => "User-Agent: Mozilla/5.0 (compatible; Senpegino/1.0)\r\nAccept: text/html\r\n",
    "follow_location" => 1
  ],
  "ssl" => ["verify_peer" => true, "verify_peer_name" => true]
]);
$html = @file_get_contents($raw, false, $ctx);
if ($html === false || strlen($html) < 40) fail("fetch failed", ["partial" => true]);

function og($html, $prop) {
  if (preg_match('/property=["\']' . preg_quote($prop, '/') . '["\']\s+content=["\']([^"\']+)/i', $html, $m)) return html_entity_decode($m[1], ENT_QUOTES, "UTF-8");
  if (preg_match('/content=["\']([^"\']+)["\']\s+property=["\']' . preg_quote($prop, '/') . '["\']/i', $html, $m)) return html_entity_decode($m[1], ENT_QUOTES, "UTF-8");
  return "";
}

$title = og($html, "og:title");
$desc = og($html, "og:description");
$positions = [];
$education = [];
$certs = [];

if (preg_match_all('/<script type="application\/ld\+json">(.+?)<\/script>/is', $html, $blocks)) {
  foreach ($blocks[1] as $blob) {
    $j = json_decode($blob, true);
    if (!$j) continue;
    $nodes = isset($j["@graph"]) ? $j["@graph"] : [$j];
    foreach ($nodes as $n) {
      if (!is_array($n)) continue;
      if (!empty($n["jobTitle"]) && !$title) $title = $n["jobTitle"];
      if (!empty($n["description"]) && !$desc) $desc = $n["description"];
      if (!empty($n["worksFor"])) {
        $wf = $n["worksFor"];
        if (isset($wf["name"])) $positions[] = ["title" => $n["jobTitle"] ?? "", "company" => $wf["name"]];
      }
      if (!empty($n["alumniOf"])) {
        $al = $n["alumniOf"];
        if (isset($al["name"])) $education[] = ["school" => $al["name"], "degree" => ""];
        if (isset($al[0])) foreach ($al as $a) if (!empty($a["name"])) $education[] = ["school" => $a["name"], "degree" => ""];
      }
    }
  }
}

$loginWall = (bool) preg_match('/sign in|authwall|session_redirect/i', substr($html, 0, 2500));
$name = trim(preg_replace('/\s*\|\s*LinkedIn.*/i', "", $title));
$bits = preg_split('/\s+/', $name);
$out = [
  "ok" => (!$loginWall && ($title || $desc)),
  "partial" => $loginWall || (!$positions && !$education),
  "headline" => $name,
  "summary" => $desc,
  "firstName" => $bits[0] ?? "",
  "lastName" => implode(" ", array_slice($bits, 1)),
  "positions" => $positions,
  "education" => $education,
  "certificates" => $certs,
  "profileUrl" => $raw
];
echo json_encode($out, JSON_UNESCAPED_UNICODE);
