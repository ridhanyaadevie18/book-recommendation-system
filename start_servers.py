import subprocess
import time
import webbrowser
import os

def start_servers():
    print("🚀 Starting Book Recommendation System...")
    
    # Start Flask backend
    print("📚 Starting Flask backend...")
    backend = subprocess.Popen(['python', 'app_simple.py'], 
                              cwd=os.getcwd(),
                              creationflags=subprocess.CREATE_NEW_CONSOLE)
    
    # Wait for backend to start
    time.sleep(3)
    
    # Start React frontend
    print("⚛️ Starting React frontend...")
    frontend = subprocess.Popen(['npm', 'start'], 
                               cwd=os.getcwd(),
                               creationflags=subprocess.CREATE_NEW_CONSOLE)
    
    # Wait for frontend to start
    time.sleep(8)
    
    print("✅ Both servers are running!")
    print("🌐 Backend: http://localhost:5000")
    print("🌐 Frontend: http://localhost:3000")
    print("\n🎉 Opening web application in browser...")
    
    # Open browser
    webbrowser.open('http://localhost:3000')
    
    print("\n📝 Application is ready! You can now:")
    print("   • Browse books")
    print("   • Create an account")
    print("   • Rate books")
    print("   • Get recommendations")
    
    input("\nPress Enter to stop servers...")
    
    # Cleanup
    backend.terminate()
    frontend.terminate()

if __name__ == "__main__":
    start_servers()