function doGet(e) {
  try {
    var count = Number(e.parameter.count) || 5;
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('題庫');
    var data = sheet.getDataRange().getValues();

    // 欄位名稱對應表 (無論試算表表頭用中文還英文，最終轉為程式內部看的 key)
    var headerMap = {
      '編號': 'id',
      '題目': 'question',
      '選項A': 'A',
      '選項B': 'B',
      '選項C': 'C',
      '選項D': 'D',
      '解答': 'answer',
      // 相容原本的英文名稱
      'id': 'id',
      'question': 'question',
      'A': 'A',
      'B': 'B',
      'C': 'C',
      'D': 'D',
      'answer': 'answer'
    };

    var headers = data[0];
    var questions = [];

    // 將資料轉為物件陣列
    for (var i = 1; i < data.length; i++) {
      var row = data[i];
      if (row[0] === '') continue; // 略過空行

      var q = {};
      for (var j = 0; j < headers.length; j++) {
        var originalHeader = headers[j];
        var mappedKey = headerMap[originalHeader] || originalHeader; // 找不到映射就用原本的
        q[mappedKey] = row[j];
      }

      // 不回傳答案給前端以免被作弊看到
      delete q['answer'];
      questions.push(q);
    }

    // 隨機打亂並取 count 題
    questions.sort(function () { return 0.5 - Math.random() });
    var selectedQuestions = questions.slice(0, count);

    var result = {
      status: 'success',
      data: selectedQuestions
    };

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var userId = payload.id;
    var answers = payload.answers || [];
    var threshold = payload.threshold || 3;

    var headerMap = {
      '編號': 'id',
      '題目': 'question',
      '選項A': 'A',
      '選項B': 'B',
      '選項C': 'C',
      '選項D': 'D',
      '解答': 'answer',
      'id': 'id',
      'question': 'question',
      'A': 'A',
      'B': 'B',
      'C': 'C',
      'D': 'D',
      'answer': 'answer'
    };

    var sheetQ = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('題庫');
    var dataQ = sheetQ.getDataRange().getValues();
    var headersQ = dataQ[0];

    // 建立試題明細字典
    var questionDict = {};
    for (var i = 1; i < dataQ.length; i++) {
      var row = dataQ[i];
      if (row[0] === '') continue;
      
      var qId = "";
      var qData = {};
      for (var j = 0; j < headersQ.length; j++) {
        var mappedKey = headerMap[headersQ[j]] || headersQ[j];
        if (mappedKey === 'id') qId = String(row[j]);
        if (mappedKey === 'answer') {
          qData[mappedKey] = String(row[j]).trim().toUpperCase();
        } else {
          qData[mappedKey] = row[j];
        }
      }
      questionDict[qId] = qData;
    }
    
    // 計算分數並生成作答明細
    var score = 0;
    var details = [];
    for (var k = 0; k < answers.length; k++) {
      var userAns = answers[k];
      var qData = questionDict[String(userAns.id)] || {};
      var correctAns = qData['answer'] || "";
      var isCorrect = false;
      
      if (correctAns && String(userAns.answer).trim().toUpperCase() === correctAns) {
        score++;
        isCorrect = true;
      }
      
      details.push({
        id: userAns.id,
        question: qData['question'] || '未知題目',
        A: qData['A'] || '',
        B: qData['B'] || '',
        C: qData['C'] || '',
        D: qData['D'] || '',
        userAns: userAns.answer,
        correctAns: correctAns,
        isCorrect: isCorrect
      });
    }

    var isPass = score >= threshold;

    // 寫入或更新紀錄 (支援累積闖關次數、總分、最高分等)
    var sheetR = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('紀錄');
    var dataR = sheetR.getDataRange().getValues();
    var timestamp = new Date();

    // 在 Records 表尋找這名玩家是否已存在
    var foundIndex = -1;
    for (var r = 1; r < dataR.length; r++) {
      if (String(dataR[r][0]) === String(userId)) {
        foundIndex = r;
        break;
      }
    }

    if (foundIndex === -1) {
      // 若為新玩家，加入新的一列
      var firstPassScore = isPass ? score : "";
      var attemptsToPass = isPass ? 1 : "";
      sheetR.appendRow([
        userId,
        1,             // 闖關次數
        score,         // 總分
        score,         // 最高分
        firstPassScore,// 第一次通關分數
        attemptsToPass,// 花了幾次通關
        timestamp      // 最近遊玩時間
      ]);
    } else {
      // 若為舊玩家，更新其數值
      var rowNum = foundIndex + 1; // Google Sheets 的 Range row 是 1-indexed
      var oldRow = dataR[foundIndex];

      var attempts = Number(oldRow[1] || 0) + 1;
      var totalScore = Number(oldRow[2] || 0) + score;
      var highestScore = Math.max(Number(oldRow[3] || 0), score);

      var firstPassScore = oldRow[4];
      var attemptsToPass = oldRow[5];

      // 若歷史紀錄中沒有通關過，且這次通關了，才寫入第一次通關的相關資料
      if (isPass && (firstPassScore === "" || firstPassScore === undefined || firstPassScore === null)) {
        firstPassScore = score;
        attemptsToPass = attempts;
      }

      // 更新整列 7 個欄位的值
      sheetR.getRange(rowNum, 1, 1, 7).setValues([[
        userId,
        attempts,
        totalScore,
        highestScore,
        firstPassScore,
        attemptsToPass,
        timestamp
      ]]);
    }

    var result = {
      status: 'success',
      score: score,
      details: details
    };

    return ContentService.createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: err.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
