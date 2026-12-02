// @reload
// Seed only the runner's disposable recent projects; normal application startup opens this project.
localStorage.setItem("lcx-recent-projects", JSON.stringify([__PROJECT__]));
setTimeout(() => location.reload(), 50);
return { reloading: true };
