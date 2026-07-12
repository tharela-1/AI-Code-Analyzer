var inputSec = document.getElementById("inputSectionComponent")
var outputSec = document.getElementById("outputSectionComponent")
var feedbackSec = document.getElementById("feedbackSectionComponent")

// Tab view in Home Page

function showInputSection(){
  inputSec.style.display = "block"
  outputSec.style.display = "none"
  feedbackSec.style.display = "none"
}
function showOutputSection(){
  inputSec.style.display = "none"
  outputSec.style.display = "block"
  feedbackSec.style.display = "none"
}
function showFeedbackSection(){
  inputSec.style.display = "none"
  outputSec.style.display = "none"
  feedbackSec.style.display = "block"
}

// Feedback section

async function sendFeedback(event){
  try{
    event.preventDefault();
    let feedback = document.getElementById("feedback").value
    if(feedback.length>1000){
      alert("Feedback sent can be almost 1000 characters")
    }
    else if(feedback.trim().length===0){
      alert("Feedback sent can't be empty.")
    }
    else{
      const response = await fetch('/feedback',{
        method: "POST",
        headers: {'Content-Type':'application/x-www-form-urlencoded'},
        body: `feedback=${encodeURIComponent(feedback)}`
      })
      if(response.ok){
        alert("Feedback sent successfully!! Thank you for your valuable feedback!!")
      }
      else{
        if(response.status === 413){
          alert("Error 413 -- Feedback Length Too Large")
        }
        else if(response.status === 400){
          alert("Error 400 -- Feedback is empty")
        }
        else if(response.status === 500){
          alert("Error 500 -- Some Internal Server error has been occurred. Please try after some time. Check your internet connection as well.")
        }
        else{
          alert("Some Error Occurred.")
        }
      }
    }
  }
  catch(err){
    alert("Network Failed! Please check your Internet connection!")
  }
}

// Generate AI Review
async function generateReview(event){
  try{
    event.preventDefault()
    let codeVal = document.getElementById("codeText").value
    if(codeVal.trim().length<=0){
      alert("Code can't be empty.")
    }
    else if(codeVal.length>10250){
      alert("Maximum code length allowed to analyze is 10250 characters.")
    }
    else{
      const response = await fetch("/getReview", {
        method: "POST",
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: `code=${encodeURIComponent(codeVal)}`
      })
      if(response.ok){
        inputSec.style.display = "none"
        outputSec.style.display = "block"
        feedbackSec.style.display = "none"
        const jsonObj = await response.json()

        let bugs = document.getElementById("codeBugsText")
        let fixes = document.getElementById("codeFixesText")
        let review = document.getElementById("codeReviewText")
        let progLang = document.getElementById("progLangText")
        let quality = document.getElementById("codeQualityText")

        bugs.value = jsonObj.bugs
        fixes.value = jsonObj.recommendedFixes
        review.value = jsonObj.review
        progLang.value = jsonObj.progLang
        quality.value = jsonObj.codeQuality
      }
      else{
        if(response.status === 413){
          alert("Error 413 -- Entered code is too large. Maximum allowed length is 10250 characters.")
        }
        else if(response.status === 500){
          alert("Error 500 -- Some Internal server error has occurred. \
  There might be some issue with the code or the AI might not have generated proper output\
  or AI might have been busy.\nCheck your internet connection as well. Please check and try again")
        }
        else{
          alert("There might be some issue with the code or the AI might not have generated proper output\
  or AI might have been busy.\nCheck your internet connection as well. Please check and try again.")
        }
      }
    }
  }
  catch(err){
    alert("Network Failed! Please check your Internet connection!")
  }
}