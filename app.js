const todoForm = document.querySelector('form')
const todoInput = document.getElementById('todo-input')
const todoListUL = document.getElementById('todo-list')
const voiceButton = document.getElementById('voice-button');

let allTodos = getTodos();
updateTodoList();

let recognition = null;
let isListening = false;

todoForm.addEventListener('submit', function(e){
    e.preventDefault();
    addTodo();
})

function addTodo() {
    const todoText = todoInput.value.trim();
    if(todoText.length > 0){
        const todoObject = {
            text: todoText,
            completed: false
        }
        allTodos.push(todoObject);
        updateTodoList();
        saveTodos();
        todoInput.value = "";
    }
}
function updateTodoList(){
    todoListUL.innerHTML="";
    allTodos.forEach((todo, todoIndex)=>{
        const todoItem = createTodoItem(todo, todoIndex);
        todoListUL.append(todoItem);
    })
}

function createTodoItem(todo, todoIndex){
    const todoId = "todo-"+todoIndex;
    const todoLI = document.createElement("li");
    const todoText = todo.text;
    todoLI.className = "todo";
    todoLI.innerHTML = `
     <input type="checkbox" id="${todoId}">
            <label class="custom-checkbox" for="${todoId}">
                <svg fill="transparent" xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3">
                    <path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/>
                </svg>
            </label>
            <label for="${todoId}" class="todo-text">
                ${todoText}
            </label>
            <button class="delete-button">
                <svg fill="var(--secondary-color)" xmlns="http://www.w3.org/2000/svg" height="24px" viewBox="0 -960 960 960" width="24px" fill="#e3e3e3">
                    <path d="M280-120q-33 0-56.5-23.5T200-200v-520h-40v-80h200v-40h240v40h200v80h-40v520q0 33-23.5 56.5T680-120H280Zm400-600H280v520h400v-520ZM360-280h80v-360h-80v360Zm160 0h80v-360h-80v360ZM280-720v520-520Z"/>
                </svg>
            </button>
            `
            const deleteButton = todoLI.querySelector(".delete-button");
            deleteButton.addEventListener("click", ()=>{
                deleteTodoItem(todoIndex);
            })
            const checkbox = todoLI.querySelector("input");
            checkbox.addEventListener("change", ()=> {
                allTodos[todoIndex].completed = checkbox.checked;
                saveTodos();
            })
            checkbox.checked = todo.completed;
            return todoLI;
}
function deleteTodoItem(todoIndex){
    allTodos = allTodos.filter((_, i)=> i !== todoIndex);
    saveTodos();
    updateTodoList();
}
function saveTodos(){
    const todoJson = JSON.stringify(allTodos);
    localStorage.setItem("todos",todoJson);
}
function getTodos(){
    const todos = localStorage.getItem("todos") || "[]";
    return JSON.parse(todos);
}

function initVoiceRecognition(){
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if(!SpeechRecognition){
        alert('Voice recognition is not supported in your browser. Please use Chrome or Edge.');  
        voiceButton.disabled = true;
        return; 
    }
    recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults= false;
    recognition.lang = 'en-US';

    recognition.onstart = function() {
        isListening = true;
        voiceButton.classList.add('listening');
        voiceButton.textContent = '🔴 Listening...';
    };

    recognition.onresult = function(event){
        const transcript = event.results[0][0].transcript;
        console.log('Heard: ', transcript);
        processVoiceCommand(transcript);
    };

    recognition.onerror = function(event) {
        console.error('Speech recognition error:', event.error);
        stopListening();
        if(event.error === 'no-speech') {
        alert('No speech detected. Please try again.');
        }
        else if(event.error === 'not-allowed') {
        alert('Microphone access denied. Please allow microphone access in your browser settings.');
        }
    };

    recognition.onend = function() {
        stopListening();
    };
}

function processVoiceCommand(text) {
    const lowerText = text.toLowerCase().trim();

    if(lowerText.startsWith('add ')){
        const task = text.substring(4).trim();
        addTodoFromVoice(task);
    }
    else if(lowerText.startsWith('delete ')) {
        const taskName = lowerText.substring(7).trim();
        deleteTodoByName(taskName);
    }
    else if(lowerText.includes(' completed') || lowerText.startsWith('complete ')) {
        let taskName;
        if(lowerText.includes(' completed')) {
            taskName = text.replace(/completed/i, '').trim();
        } else{
            taskName = text.substring(9).trim();
        }
        completeTodoByName(taskName);
    }
    else{
        addTodoFromVoice(text);
    }
}

function addTodoFromVoice(taskText) {
    if(taskText.length > 0){
        const todoObject = {
            text: taskText,
            completed: false
        };
        allTodos.push(todoObject);
        updateTodoList();
        saveTodos();

        showVoiceFeedback(`Added: ${taskText}`, 'success');
    }
}

function deleteTodoByName(taskName) {
    const lowerTaskName = taskName.toLowerCase();
    const index = allTodos.findIndex(todo => 
        todo.text.toLowerCase().includes(lowerTaskName)
    );
    if(index !== -1) {
        const deletedTask = allTodos[index].text;
        allTodos = allTodos.filter((_, i) => i !== index);
        saveTodos();
        updateTodoList();
        showVoiceFeedback(`Deleted: ${deletedTask}`, 'success');
    } else{
        showVoiceFeedback(`Task "${taskName}" not found`, 'error');
    }
}

function completeTodoByName(taskName){
    const lowerTaskName = taskName.toLowerCase();
    const todo = allTodos.find(todo => 
        todo.text.toLowerCase().includes(lowerTaskName)
    );
    if(todo) {
        todo.completed = true;
        saveTodos();
        updateTodoList();
        showVoiceFeedback(`Completed: ${todo.text}`, 'success');
    } else{
        showVoiceFeedback(`Task "${taskName}" not found`, 'error');
    }
}

function showVoiceFeedback(message, type){
    todoInput.value = message;
    todoInput.style.color = type === 'success' ? 'var(--accent-color)' : '#ff0033';
    setTimeout(() => {
        todoInput.value = '';
        todoInput.style.color = 'var(--text-color)';
    }, 2000);
}
function stopListening() {
    isListening = false;
    voiceButton.classList.remove('listening');
    voiceButton.textContent = '🎤 VOICE';
}

voiceButton.addEventListener('click', () => {
    if(!recognition) {
        initVoiceRecognition();
    }
    if(isListening) {
        recognition.stop();
    } 
    else{
        recognition.start();
    }
});

initVoiceRecognition();