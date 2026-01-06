<?php
declare(strict_types=1);

// ---- CORS (for local React dev) ----
header("Access-Control-Allow-Origin: https://survey-frontend-474242787836.europe-west2.run.app");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=utf-8");
if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") exit;

// ---- Load .env (simple) ----
$envPath = __DIR__ . "/.env";
if (!file_exists($envPath)) {
  http_response_code(500);
  echo json_encode(["error" => ".env missing in php-api/"]);
  exit;
}
$env = parse_ini_file($envPath);
foreach ($env as $k => $v) {
  $_ENV[$k] = $v;
}

// ---- DB connect (PDO) ----
function db(): PDO {
  static $pdo = null;
  if ($pdo) return $pdo;

  // $host = $_ENV["DB_HOST"] ?? "";
  // $port = $_ENV["DB_PORT"] ?? "6543";
  // $name = $_ENV["DB_NAME"] ?? "postgres";
  // $user = $_ENV["DB_USER"] ?? "";
  // $pass = $_ENV["DB_PASSWORD"] ?? "";

  $host = getenv("DB_HOST") ?: "";
  $port = getenv("DB_PORT") ?: "5432";
  $name = getenv("DB_NAME") ?: "postgres";
  $user = getenv("DB_USER") ?: "";
  $pass = getenv("DB_PASSWORD") ?: "";


  $dsn = "pgsql:host={$host};port={$port};dbname={$name};sslmode=require";
  $pdo = new PDO($dsn, $user, $pass, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
  ]);
  return $pdo;
}

function jsonBody(): array {
  $raw = file_get_contents("php://input");
  if (!$raw) return [];
  $data = json_decode($raw, true);
  return is_array($data) ? $data : [];
}

$method = $_SERVER["REQUEST_METHOD"];
$path = parse_url($_SERVER["REQUEST_URI"], PHP_URL_PATH);

// Expect: /surveys or /surveys/{id}
$parts = array_values(array_filter(explode("/", $path)));
$route = $parts[0] ?? "";
$id = $parts[1] ?? null;

try {
  if ($route !== "surveys") {
    http_response_code(404);
    echo json_encode(["error" => "Not found"]);
    exit;
  }

  // READ
  if ($method === "GET" && $id === null) {
    $stmt = db()->query("select id, title, description, score, created_at from public.surveys order by created_at desc");
    echo json_encode($stmt->fetchAll());
    exit;
  }

  // CREATE
  if ($method === "POST" && $id === null) {
    $b = jsonBody();
    $title = trim((string)($b["title"] ?? ""));
    $description = (string)($b["description"] ?? "");
    $score = $b["score"] ?? null;

    if ($title === "") {
      http_response_code(400);
      echo json_encode(["error" => "title is required"]);
      exit;
    }

    $stmt = db()->prepare("insert into public.surveys (title, description, score) values (:t, :d, :s) returning id, title, description, score, created_at");
    $stmt->execute([
      ":t" => $title,
      ":d" => $description,
      ":s" => $score,
    ]);
    echo json_encode($stmt->fetch());
    exit;
  }

  // UPDATE
  if ($method === "PUT" && $id !== null) {
    $b = jsonBody();
    $title = trim((string)($b["title"] ?? ""));
    $description = (string)($b["description"] ?? "");
    $score = $b["score"] ?? null;

    if ($title === "") {
      http_response_code(400);
      echo json_encode(["error" => "title is required"]);
      exit;
    }

    $stmt = db()->prepare("update public.surveys set title=:t, description=:d, score=:s where id=:id returning id, title, description, score, created_at");
    $stmt->execute([
      ":t" => $title,
      ":d" => $description,
      ":s" => $score,
      ":id" => $id,
    ]);
    $row = $stmt->fetch();
    if (!$row) {
      http_response_code(404);
      echo json_encode(["error" => "survey not found"]);
      exit;
    }
    echo json_encode($row);
    exit;
  }

  // DELETE
  if ($method === "DELETE" && $id !== null) {
    $stmt = db()->prepare("delete from public.surveys where id=:id returning id");
    $stmt->execute([":id" => $id]);
    $row = $stmt->fetch();
    if (!$row) {
      http_response_code(404);
      echo json_encode(["error" => "survey not found"]);
      exit;
    }
    echo json_encode(["deleted" => $row["id"]]);
    exit;
  }

  http_response_code(405);
  echo json_encode(["error" => "Method not allowed"]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(["error" => $e->getMessage()]);
}
