// ==================================================
// Push leaderboard JSON to GitHub (api_response.json)
// Lets the site get fresh data without sharing the Sheet outside the org.
//
// Setup (once):
//   1. Project Settings (gear icon) → Script Properties → add:
//        GITHUB_TOKEN = <fine-grained token, Contents: Read and write, only repo LeaderBoard>
//   2. Select function `setupPushTrigger` → Run → Authorize.
//   3. Select function `pushLeaderboardToGitHub` → Run once to test.
// ==================================================

var GH_OWNER = 'deltatrap99';
var GH_REPO = 'LeaderBoard';
var GH_BRANCH = 'main';
var GH_PATH = 'api_response.json';

function pushLeaderboardToGitHub() {
  var token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('Thiếu GITHUB_TOKEN trong Script Properties');

  var json = JSON.stringify(buildLeaderboardJson(), null, 2) + '\n';

  // Skip if nothing changed since last push (avoids useless commits/redeploys)
  var hash = Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, json, Utilities.Charset.UTF_8));
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('LAST_PUSH_HASH') === hash) {
    Logger.log('Không có thay đổi, bỏ qua.');
    return;
  }

  var api = 'https://api.github.com/repos/' + GH_OWNER + '/' + GH_REPO + '/contents/' + GH_PATH;
  var headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28'
  };

  // Current file sha (required to update an existing file)
  var sha = null;
  var getRes = UrlFetchApp.fetch(api + '?ref=' + GH_BRANCH, { headers: headers, muteHttpExceptions: true });
  if (getRes.getResponseCode() === 200) {
    sha = JSON.parse(getRes.getContentText()).sha;
  } else if (getRes.getResponseCode() !== 404) {
    throw new Error('GitHub GET lỗi ' + getRes.getResponseCode() + ': ' + getRes.getContentText());
  }

  var body = {
    message: 'chore(data): cập nhật bảng xếp hạng ' +
      Utilities.formatDate(new Date(), 'Asia/Ho_Chi_Minh', 'dd/MM/yyyy HH:mm'),
    content: Utilities.base64Encode(json, Utilities.Charset.UTF_8),
    branch: GH_BRANCH
  };
  if (sha) body.sha = sha;

  var putRes = UrlFetchApp.fetch(api, {
    method: 'put',
    headers: headers,
    contentType: 'application/json',
    payload: JSON.stringify(body),
    muteHttpExceptions: true
  });
  var code = putRes.getResponseCode();
  if (code !== 200 && code !== 201) {
    throw new Error('GitHub PUT lỗi ' + code + ': ' + putRes.getContentText());
  }
  props.setProperty('LAST_PUSH_HASH', hash);
  Logger.log('Đã đẩy dữ liệu lên GitHub.');
}

// Run once: creates a trigger that pushes every 30 minutes
function setupPushTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'pushLeaderboardToGitHub') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('pushLeaderboardToGitHub').timeBased().everyMinutes(30).create();
  Logger.log('Đã tạo trigger 30 phút/lần.');
}
