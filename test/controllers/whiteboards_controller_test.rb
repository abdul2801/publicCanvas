require "test_helper"

class WhiteboardsControllerTest < ActionDispatch::IntegrationTest
  test "should get index" do
    get whiteboards_index_url
    assert_response :success
  end
end
