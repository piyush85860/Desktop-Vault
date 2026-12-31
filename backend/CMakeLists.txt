cmake_minimum_required(VERSION 3.24)
project(DesktopLockerBackend VERSION 0.1.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

option(DESKTOP_LOCKER_BUILD_TESTS "Build backend tests" OFF)

add_library(desktop_locker_backend STATIC
    src/backend.cpp
)

target_include_directories(desktop_locker_backend
    PUBLIC include
)

if(MSVC)
    target_compile_options(desktop_locker_backend PRIVATE /W4 /permissive-)
else()
    target_compile_options(desktop_locker_backend PRIVATE -Wall -Wextra -Wpedantic)
endif()

if(DESKTOP_LOCKER_BUILD_TESTS)
    enable_testing()
    # Test targets will be added with the first implemented backend milestone.
endif()
